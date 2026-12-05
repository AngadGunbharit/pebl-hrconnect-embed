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
        title: 'Start date at risk: deposit unpaid',
        detail: `Pebl sends ${hire.firstName}'s contract as soon as the deposit arrives. Paying today keeps ${formatDate(hire.startDate)}.`,
        action: { label: 'Pay deposit', to: '/hiring?hire=current' },
      })
    } else if (risk.atRisk) {
      alerts.push({ id: 'risk', tone: 'warning', title: risk.label, detail: risk.reason, action: { label: 'Open tracker', to: '/hiring?hire=current' } })
    }
    if (hire.status === 'contract_ready') {
      alerts.push({
        id: 'contract',
        tone: 'warning',
        title: `${hire.firstName}'s contract is ready for you`,
        detail: 'Approve it today and it reaches her the same day.',
        action: { label: 'Review contract', to: '/hiring?hire=current' },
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
          title: `Salary is ${gap}% below the market median for this role in ${c.market.city}`,
          detail: `Median ${formatMoney(c.market.median, c.currency)} a year. Offers below the median are declined more often. You can still change it before you approve the contract.`,
          hasMoney: true,
        })
      }
    }
    if (c.popularBenefit && !hire.includePopularBenefit) {
      alerts.push({
        id: 'benefit',
        tone: 'info',
        title: `${c.popularBenefit.adoption} add ${c.popularBenefit.label.toLowerCase()} in ${c.name}`,
        detail: `About ${formatMoney(c.popularBenefit.monthly, c.currency)} a month. It's often the first thing candidates ask about.`,
        hasMoney: true,
      })
    }
  }

  if (hire && hasReached(hire, 'signed') && !state.flags.time_off_sync) {
    alerts.push({
      id: 'timeoff',
      tone: 'info',
      title: `${hire.firstName}'s time off isn't in HRConnect yet`,
      detail: 'Turn on Time off sync so her leave shows and gets approved like everyone else’s.',
      action: { label: 'Open Settings', to: '/settings' },
    })
  }

  if (state.flags.contractor_conversion) {
    const atRisk = contractors.filter((k) => contractorRisk(k).level === 'high' && !state.conversionsRequested.includes(k.id))
    if (atRisk.length > 0) {
      alerts.push({
        id: 'contractors',
        tone: 'warning',
        title: `${atRisk.length} of your ${contractors.length} contractors in Brazil look like employees`,
        detail: 'They work full time, under your managers, for over a year. That is a misclassification risk.',
        action: { label: 'See risk and cost', to: '/people/contractors' },
      })
    }
  }

  return alerts
}
