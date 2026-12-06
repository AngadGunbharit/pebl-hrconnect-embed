import type { CountryCode } from '../config/flags'
import { t } from '../i18n'
import { company } from './company'

export interface Person {
  id: string
  name: string
  title: string
  department: string
  managerId?: string
  city: string
  country: CountryCode
  email: string
  startDate: string
  /** How they are employed. 'eor' = employed through Pebl as employer of record. */
  employment: 'entity' | 'eor'
  timeOff: { balanceDays: number; booked: { from: string; to: string; days: number; type: string; requestId?: string }[] }
}

/** Email follows the active customer's domain. */
const p = (person: Omit<Person, 'employment' | 'email'> & { employment?: Person['employment'] }): Person => ({
  employment: 'entity',
  ...person,
  get email() {
    return `${person.name.toLowerCase().replace(/[^a-z]+/g, '.')}@${company.emailDomain}`
  },
})

export const people: Person[] = [
  p({ id: 'alex-morgan', name: 'Alex Morgan', title: 'Chief Executive Officer', department: 'Executive', city: 'San Francisco', country: 'US', startDate: '2018-04-02', timeOff: { balanceDays: 14, booked: [] } }),
  p({ id: 'priya-shah', name: 'Priya Shah', title: 'Head of People', department: 'People', managerId: 'alex-morgan', city: 'New York', country: 'US', startDate: '2020-09-14', timeOff: { balanceDays: 18, booked: [{ from: '2027-03-22', to: '2027-03-26', days: 5, type: 'Vacation' }] } }),
  p({ id: 'sam-rivera', name: 'Sam Rivera', title: 'Head of Engineering', department: 'Engineering', managerId: 'alex-morgan', city: 'San Francisco', country: 'US', startDate: '2019-01-07', timeOff: { balanceDays: 12, booked: [{ from: '2027-02-25', to: '2027-02-26', days: 2, type: 'Vacation' }] } }),
  p({ id: 'dana-lee', name: 'Dana Lee', title: 'Finance Director', department: 'Finance', managerId: 'alex-morgan', city: 'New York', country: 'US', startDate: '2021-02-01', timeOff: { balanceDays: 16, booked: [] } }),
  p({ id: 'nina-patel', name: 'Nina Patel', title: 'VP of Sales', department: 'Sales', managerId: 'alex-morgan', city: 'New York', country: 'US', startDate: '2021-06-21', timeOff: { balanceDays: 9, booked: [] } }),
  p({ id: 'emily-zhang', name: 'Emily Zhang', title: 'Senior Product Manager', department: 'Product', managerId: 'alex-morgan', city: 'San Francisco', country: 'US', startDate: '2022-03-14', timeOff: { balanceDays: 15, booked: [{ from: '2027-03-08', to: '2027-03-12', days: 5, type: 'Vacation' }] } }),
  p({ id: 'leo-park', name: 'Leo Park', title: 'Staff Software Engineer', department: 'Engineering', managerId: 'sam-rivera', city: 'Seattle', country: 'US', startDate: '2020-11-02', timeOff: { balanceDays: 11, booked: [] } }),
  p({ id: 'tom-whitaker', name: 'Tom Whitaker', title: 'Engineering Manager', department: 'Engineering', managerId: 'sam-rivera', city: 'London', country: 'GB', startDate: '2021-08-09', timeOff: { balanceDays: 20, booked: [{ from: '2027-02-19', to: '2027-02-19', days: 1, type: 'Personal' }] } }),
  p({ id: 'owen-price', name: 'Owen Price', title: 'Software Engineer', department: 'Engineering', managerId: 'tom-whitaker', city: 'London', country: 'GB', startDate: '2023-05-15', timeOff: { balanceDays: 22, booked: [] } }),
  p({ id: 'jordan-blake', name: 'Jordan Blake', title: 'Senior Product Designer', department: 'Design', managerId: 'emily-zhang', city: 'Austin', country: 'US', startDate: '2022-10-03', timeOff: { balanceDays: 13, booked: [] } }),
  p({ id: 'lauren-byrne', name: 'Lauren Byrne', title: 'People Operations Manager', department: 'People', managerId: 'priya-shah', city: 'New York', country: 'US', startDate: '2022-01-10', timeOff: { balanceDays: 17, booked: [] } }),
  // Tessel Bank's compliance approver. In the shared demo cast so every profile has the same people.
  p({ id: 'grace-okafor', name: 'Grace Okafor', title: 'Head of Compliance', department: 'Finance', managerId: 'alex-morgan', city: 'New York', country: 'US', startDate: '2021-09-06', timeOff: { balanceDays: 14, booked: [] } }),
  p({ id: 'olivia-hughes', name: 'Olivia Hughes', title: 'Customer Success Lead', department: 'Customer Success', managerId: 'nina-patel', city: 'Manchester', country: 'GB', startDate: '2023-02-20', timeOff: { balanceDays: 19, booked: [] } }),
]

export function findPerson(id: string | undefined): Person | undefined {
  return people.find((x) => x.id === id)
}

/** The candidate from the CEO's message. Pre-fills the demo; Priya can edit everything. */
export const candidate = {
  firstName: 'Maria',
  lastName: 'Costa',
  personalEmail: 'maria.costa@example.com',
  title: 'Senior Software Engineer',
  department: 'Engineering',
  managerId: 'sam-rivera',
  city: 'Lisbon',
  country: 'PT' as CountryCode,
  salary: 60_000,
  startDate: '2027-03-01',
}

/** Maria's named Pebl HR specialist (fictional). */
export const specialist = {
  name: 'Inês Ferreira',
  get role() {
    return t('specialist.role')
  },
  get languages() {
    return t('specialist.languages')
  },
  get responseTime() {
    return t('specialist.responseTime')
  },
}
