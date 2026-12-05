import { useStore } from '../../app/store'
import { company } from '../../data/company'
import { people, type Person } from '../../data/people'
import { estimateCost } from '../quote/estimateCost'
import { confirmedHire } from '../sync/events'
import { balance, type TimeOffRequest } from '../timeoff/requests'
import { hasReached, type Hire } from '../tracker/status'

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
    email: `${h.firstName}.${h.lastName}@northwindlabs.com`.toLowerCase(),
    startDate: h.startDate,
    employment: 'eor',
    timeOff: {
      // Balance comes from her real requests: policy entitlement minus approved leave.
      balanceDays: balance(h, requests).remaining,
      booked: approved.map((r) => ({ from: r.from, to: r.to, days: r.days, type: r.type, requestId: r.id })),
    },
  }
}

/** One workforce: entity employees and EOR employees in one list, one headcount, one cost. */
export function useWorkforce() {
  const { state } = useStore()
  // HRConnect's view of the hire: only statuses Pebl has delivered.
  const hire = confirmedHire(state.hire, state.sync)
  const included = hire && hasReached(hire, 'signed') ? hire : null
  const list = included ? [...people, hireToPerson(included, state.timeOffRequests)] : people
  const hireCostUsd = included
    ? estimateCost(included.country, included.salary, { includePopularBenefit: included.includePopularBenefit }).usd.annualTotal
    : 0
  return {
    people: list,
    hire: included,
    headcount: company.headcount + (included ? 1 : 0),
    annualCostUsd: company.annualPeopleCostUsd + hireCostUsd,
    hireCostUsd,
  }
}
