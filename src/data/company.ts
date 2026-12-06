import type { CountryCode } from '../config/flags'
import { activeProfile } from './customers'
import { t } from '../i18n'
import { formatTime } from '../lib/dates'

/** The active customer's company details. Read through getters, so switching customers updates every screen. */
export const company = {
  get id() {
    return activeProfile().id
  },
  get name() {
    return activeProfile().name
  },
  get legalName() {
    return activeProfile().legalName
  },
  get industry() {
    return t(activeProfile().industry)
  },
  get headcount() {
    return activeProfile().headcount
  },
  get entities() {
    return activeProfile().entities
  },
  get address() {
    return activeProfile().address
  },
  get taxId() {
    return activeProfile().taxId
  },
  billingContactId: 'dana-lee',
  /** Annual fully loaded people cost before the new hire, USD. Illustrative. */
  get annualPeopleCostUsd() {
    return activeProfile().annualPeopleCostUsd
  },
  get departments() {
    return activeProfile().departments
  },
  get emailDomain() {
    return activeProfile().emailDomain
  },
}

/** Where the company's employees work today, by entity. Illustrative; sums to headcount and people cost. */
export function entityWorkforce(): { code: CountryCode; entity: string; people: number; annualCostUsd: number }[] {
  return activeProfile().entityWorkforce
}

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
