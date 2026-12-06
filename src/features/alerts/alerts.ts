/**
 * Alerts, computed from state. Two kinds, kept apart on purpose:
 *
 * - Essential (MVP, always on, not a flag): deposit blockers, contract approval,
 *   factual start-date risk, the time-off rollout. Employment can't proceed without these.
 * - Market intelligence (future concept, M4, behind market_insights): pay benchmarks
 *   and benefit adoption. Off in the default MVP.
 *
 * Each alert flags the problem, explains it plainly and says what to do.
 */
import type { DemoState } from '../../app/store'
import { featureOn } from '../../config/flags'
import { contractors, contractorRisk } from '../../data/contractors'
import { countries } from '../../data/countries'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { confirmedHire } from '../sync/events'
import { blockerFor, hasReached, startDateRisk } from '../tracker/status'
import { intlLocale, t, tp } from '../../i18n'
import { findPerson } from '../../data/people'
import { leaveTypeLabel } from '../timeoff/requests'
import { mine, personName } from '../timeoff/team'

export interface Alert {
  id: string
  kind: 'essential' | 'insight'
  tone: 'danger' | 'warning' | 'info'
  title: string
  detail: string
  /** Money in the detail means the "Estimate · illustrative" label is shown. */
  hasMoney?: boolean
  action?: { label: string; to: string }
}

export function computeAlerts(state: DemoState): Alert[] {
  const alerts: Alert[] = []
  // Alerts live in HRConnect, so they use only what Pebl has delivered.
  const confirmed = confirmedHire(state.hire, state.sync)
  const hire = confirmed && confirmed.status !== 'cancelled' ? confirmed : null

  if (hire && hire.status !== 'draft') {
    const blocker = blockerFor(hire)
    const risk = startDateRisk(hire, state.now)
    if (blocker) {
      alerts.push({
        id: 'deposit',
        kind: 'essential',
        tone: 'danger',
        title: t('alert.depositTitle'),
        detail: t('alert.depositDetail', { name: hire.firstName, date: formatDate(hire.startDate) }),
        action: { label: t('alert.payDeposit'), to: '/hiring?hire=current' },
      })
    } else if (risk.atRisk) {
      alerts.push({ id: 'risk', kind: 'essential', tone: 'warning', title: risk.label, detail: risk.reason, action: { label: t('alert.openTracker'), to: '/hiring?hire=current' } })
    }
    if (hire.status === 'contract_ready') {
      alerts.push({
        id: 'contract',
        kind: 'essential',
        tone: 'warning',
        title: t('alert.contractTitle', { name: hire.firstName }),
        detail: t('alert.contractDetail'),
        action: { label: t('alert.reviewContract'), to: '/hiring?hire=current' },
      })
    }
  }

  // Time off requests: the ones Priya decides, then Maria's while her manager decides (HRConnect only when the rollout is on).
  const range = (from: string, to: string) => (from === to ? formatDate(from) : t('profile.range', { from: formatDate(from), to: formatDate(to) }))
  for (const r of mine(state.teamRequests)) {
    const name = personName(r.personId)
    alerts.push({
      id: `leave-${r.id}`,
      kind: 'essential',
      tone: 'warning',
      title: t('alert.leaveTitle', { name, days: tp('common.days', r.days) }),
      detail: t('alert.leaveMine', { type: leaveTypeLabel(r.type), range: range(r.from, r.to), first: name.split(' ')[0] }),
      action: { label: t('alert.reviewLeave'), to: '/time-off' },
    })
  }
  if (hire && featureOn(state, 'time_off_sync')) {
    for (const r of state.timeOffRequests.filter((x) => x.status === 'pending' && x.channel === 'hrconnect')) {
      alerts.push({
        id: `leave-${r.id}`,
        kind: 'essential',
        tone: 'info',
        title: t('alert.leaveTitle', { name: `${hire.firstName} ${hire.lastName}`, days: tp('common.days', r.days) }),
        detail: t('alert.leaveEor', { type: leaveTypeLabel(r.type), range: range(r.from, r.to), approver: findPerson(r.approverId)?.name ?? '' }),
        action: { label: t('alert.reviewLeave'), to: '/time-off' },
      })
    }
  }

  if (hire && !hasReached(hire, 'signed') && featureOn(state, 'market_insights')) {
    const c = countries[hire.country]
    if (c.market) {
      const gap = Math.round(((c.market.median - hire.salary) / c.market.median) * 100)
      if (gap >= 5) {
        alerts.push({
          id: 'salary',
          kind: 'insight',
          tone: 'info',
          title: t('alert.salaryTitle', { pct: gap, city: c.market.city }),
          detail: t('alert.salaryDetail', { amount: formatMoney(c.market.median, c.currency) }),
          hasMoney: true,
        })
      }
    }
    if (c.popularBenefit && !hire.includePopularBenefit) {
      alerts.push({
        id: 'benefit',
        kind: 'insight',
        tone: 'info',
        title: t('alert.benefitTitle', { adoption: c.popularBenefit.adoption, benefit: c.popularBenefit.label.toLocaleLowerCase(intlLocale()), country: c.name }),
        detail: t('alert.benefitDetail', { amount: formatMoney(c.popularBenefit.monthly, c.currency) }),
        hasMoney: true,
      })
    }
  }

  if (hire && hasReached(hire, 'signed') && !featureOn(state, 'time_off_sync')) {
    alerts.push({
      id: 'timeoff',
      kind: 'essential',
      tone: 'info',
      title: t('alert.timeoffTitle', { name: hire.firstName }),
      detail: t('alert.timeoffDetail'),
      action: { label: t('add.openSettings'), to: '/settings' },
    })
  }

  if (featureOn(state, 'contractor_conversion')) {
    const atRisk = contractors.filter((k) => contractorRisk(k).level === 'high' && !state.conversionsRequested.includes(k.id))
    if (atRisk.length > 0) {
      alerts.push({
        id: 'contractors',
        kind: 'insight',
        tone: 'warning',
        title: t('alert.contractorsTitle', { n: atRisk.length, total: contractors.length }),
        detail: t('alert.contractorsDetail'),
        action: { label: t('people.seeRisk'), to: '/people/contractors' },
      })
    }
  }

  return alerts
}
