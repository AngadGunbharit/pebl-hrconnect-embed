import type { CountryCode } from '../config/flags'

export const company = {
  name: 'Northwind Labs',
  legalName: 'Northwind Labs, Inc.',
  industry: 'Software',
  headcount: 400,
  entities: ['US', 'GB'] as CountryCode[],
  address: '548 Market Street, Suite 300, San Francisco, CA 94104, United States',
  taxId: 'EIN 84-2931047',
  billingContactId: 'dana-lee',
  /** Annual fully loaded people cost before the new hire, USD. Illustrative. */
  annualPeopleCostUsd: 58_400_000,
  departments: ['Engineering', 'Product', 'Design', 'Sales', 'Customer Success', 'Finance', 'People', 'Executive'],
}

export function hasEntity(code: CountryCode): boolean {
  return company.entities.includes(code)
}

/** Demo clock starts Monday 15 February 2027, 9:04 am. March 1, 2027 is a Monday. */
export const DEMO_START = '2027-02-15T09:04:00Z'

export const ceoMessage = {
  fromId: 'alex-morgan',
  time: '9:04 am',
  text: 'We found a great engineer in Lisbon. Can we get her started March 1?',
}
