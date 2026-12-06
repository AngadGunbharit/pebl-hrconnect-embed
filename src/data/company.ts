import type { CountryCode } from '../config/flags'
import { t } from '../i18n'
import { formatTime } from '../lib/dates'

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

/**
 * Where Northwind's 400 employees work today, by entity. Illustrative.
 * Sums to company.headcount (400) and company.annualPeopleCostUsd ($58.4M).
 */
export const entityWorkforce: { code: CountryCode; entity: string; people: number; annualCostUsd: number }[] = [
  { code: 'US', entity: 'Northwind Labs, Inc.', people: 318, annualCostUsd: 49_100_000 },
  { code: 'GB', entity: 'Northwind Labs Ltd', people: 82, annualCostUsd: 9_300_000 },
]

export function hasEntity(code: CountryCode): boolean {
  return company.entities.includes(code)
}

/** Demo clock starts Monday 15 February 2027, 9:04 am. March 1, 2027 is a Monday. */
export const DEMO_START = '2027-02-15T09:04:00Z'

export const ceoMessage = {
  fromId: 'alex-morgan',
  get time() {
    return formatTime(DEMO_START)
  },
  get text() {
    return t('ceo.text')
  },
}
