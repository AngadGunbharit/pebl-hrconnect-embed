import { useStore } from '../../app/store'
import { company } from '../../data/company'
import { people, type Person } from '../../data/people'
import { estimateCost } from '../quote/estimateCost'
import { confirmedHire } from '../sync/events'
import { balance, type TimeOffRequest } from '../timeoff/requests'
import { hasReached, type Hire } from '../tracker/status'
import { t } from '../../i18n'
import { formatNumber } from '../../lib/money'

export const HIRE_PERSON_ID = 'maria-costa'

/** An EOR hire becomes a Person like everyone else once the contract is signed. */
export function hireToPerson(h: Hire, requests: TimeOffRequest[] = []): Person {
  const approved = requests.filter((r) => r.personId === h.id && r.status === 'approved')
  return {
    id: HIRE_PERSON_ID,
    name: `${h.firstName} ${h.lastName}`,
    title: h.title,
    department: h.department,
    managerId: h.managerId,
    city: h.city,
    country: h.country,
    email: `${h.firstName}.${h.lastName}@${company.emailDomain}`.toLowerCase(),
    startDate: h.startDate,
    employment: 'eor',
    timeOff: {
      // Balance comes from her real requests: policy entitlement minus approved leave.
      balanceDays: balance(h, requests).remaining,
      booked: approved.map((r) => ({ from: r.from, to: r.to, days: r.days, type: r.type, requestId: r.id })),
    },
  }
}

/**
 * One workforce: entity employees and EOR employees in one list.
 * Active headcount counts people who have started (status `active`).
 * Upcoming counts signed hires who haven't started yet: they are committed cost, not headcount.
 */
export function useWorkforce() {
  const { state } = useStore()
  // HRConnect's view of the hire: only statuses Pebl has delivered.
  const hire = confirmedHire(state.hire, state.sync)
  const signed = hire && hasReached(hire, 'signed') ? hire : null
  const activeHire = signed?.status === 'active' ? signed : null
  const upcomingHire = signed && !activeHire ? signed : null
  const person = signed ? hireToPerson(signed, state.timeOffRequests) : null

  const hireCost = signed ? estimateCost(signed.country, signed.salary, { includePopularBenefit: signed.includePopularBenefit }).usd : null
  const activeAnnualCostUsd = company.annualPeopleCostUsd + (activeHire && hireCost ? hireCost.annualTotal : 0)

  return {
    /** Everyone in the directory, including upcoming hires (shown in their own group). */
    people: person ? [...people, person] : people,
    upcoming: upcomingHire && person ? [person] : [],
    /** The EOR hire once signed (active or upcoming). */
    hire: signed,
    activeHire,
    upcomingHire,
    activeHeadcount: company.headcount + (activeHire ? 1 : 0),
    upcomingCount: upcomingHire ? 1 : 0,
    activeAnnualCostUsd,
    activeMonthlyCostUsd: activeAnnualCostUsd / 12,
    /** Signed, not started: cost the company has committed to from the start date. */
    committedMonthlyCostUsd: upcomingHire && hireCost ? hireCost.monthlyTotal : 0,
    hireCost,
  }
}

/** "400 active · 1 upcoming", or "401 active". */
export function headcountLine(active: number, upcoming: number): string {
  return upcoming ? t('headcount.activeUpcoming', { active: formatNumber(active), upcoming }) : t('headcount.active', { active: formatNumber(active) })
}
