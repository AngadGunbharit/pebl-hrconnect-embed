import { useStore } from '../../app/store'
import { company } from '../../data/company'
import { people, type Person } from '../../data/people'
import { estimateCost } from '../quote/estimateCost'
import { hasReached, type Hire } from '../tracker/status'

export const HIRE_PERSON_ID = 'maria-costa'

/** An EOR hire becomes a Person like everyone else once the contract is signed. */
export function hireToPerson(h: Hire): Person {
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
      balanceDays: Number(h.terms.annualLeaveDays ?? 22),
      booked: [{ from: '2027-04-19', to: '2027-04-23', days: 5, type: 'Vacation' }],
    },
  }
}

/** One workforce: entity employees and EOR employees in one list, one headcount, one cost. */
export function useWorkforce() {
  const { state } = useStore()
  const hire = state.hire
  const included = hire && hasReached(hire, 'signed') ? hire : null
  const list = included ? [...people, hireToPerson(included)] : people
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
