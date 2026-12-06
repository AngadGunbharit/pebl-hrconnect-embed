/**
 * Consultant alerts: advice a Pebl consultant would give, computed from state.
 * Each alert flags the problem, explains it plainly and recommends the fix.
 * Shown only when the customer has consultant_alerts on.
 */
import type { DemoState } from '../../app/store'
import { contractors, contractorRisk } from '../../data/contractors'
import { countries } from '../../data/countries'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { confirmedHire } from '../sync/events'
import { blockerFor, hasReached, startDateRisk } from '../tracker/status'
import { intlLocale, t } from '../../i18n'

export interface Alert {
  id: string
  tone: 'danger' | 'warning' | 'info'
  title: string
  detail: string
  /** Money in the detail means the "Estimate · illustrative" label is shown. */
  hasMoney?: boolean
  action?: { label: string; to: string }
}

export function computeAlerts(state: DemoState): Alert[] {
  if (!state.flags.consultant_alerts) return []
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
        tone: 'danger',
        title: t('alert.depositTitle'),
        detail: t('alert.depositDetail', { name: hire.firstName, date: formatDate(hire.startDate) }),
        action: { label: t('alert.payDeposit'), to: '/hiring?hire=current' },
      })
    } else if (risk.atRisk) {
      alerts.push({ id: 'risk', tone: 'warning', title: risk.label, detail: risk.reason, action: { label: t('alert.openTracker'), to: '/hiring?hire=current' } })
    }
    if (hire.status === 'contract_ready') {
      alerts.push({
        id: 'contract',
        tone: 'warning',
        title: t('alert.contractTitle', { name: hire.firstName }),
        detail: t('alert.contractDetail'),
        action: { label: t('alert.reviewContract'), to: '/hiring?hire=current' },
      })
    }
  }

  if (hire && !hasReached(hire, 'signed')) {
    const c = countries[hire.country]
    if (c.market) {
      const gap = Math.round(((c.market.median - hire.salary) / c.market.median) * 100)
      if (gap >= 5) {
        alerts.push({
          id: 'salary',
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
        tone: 'info',
        title: t('alert.benefitTitle', { adoption: c.popularBenefit.adoption, benefit: c.popularBenefit.label.toLocaleLowerCase(intlLocale()), country: c.name }),
        detail: t('alert.benefitDetail', { amount: formatMoney(c.popularBenefit.monthly, c.currency) }),
        hasMoney: true,
      })
    }
  }

  if (hire && hasReached(hire, 'signed') && !state.flags.time_off_sync) {
    alerts.push({
      id: 'timeoff',
      tone: 'info',
      title: t('alert.timeoffTitle', { name: hire.firstName }),
      detail: t('alert.timeoffDetail'),
      action: { label: t('add.openSettings'), to: '/settings' },
    })
  }

  if (state.flags.contractor_conversion) {
    const atRisk = contractors.filter((k) => contractorRisk(k).level === 'high' && !state.conversionsRequested.includes(k.id))
    if (atRisk.length > 0) {
      alerts.push({
        id: 'contractors',
        tone: 'warning',
        title: t('alert.contractorsTitle', { n: atRisk.length, total: contractors.length }),
        detail: t('alert.contractorsDetail'),
        action: { label: t('people.seeRisk'), to: '/people/contractors' },
      })
    }
  }

  return alerts
}
