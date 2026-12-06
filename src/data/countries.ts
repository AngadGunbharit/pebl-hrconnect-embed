import type { CountryCode } from '../config/flags'
import { countryName, t, type Vars } from '../i18n'
import type { MessageKey } from '../i18n/en'

/**
 * Descriptive country data for the demo. All figures are illustrative, not
 * Pebl pricing and not legal advice. Legal limits live in config/flags.ts.
 *
 * Text fields are getters, so they read in the current language wherever they're used.
 * Country names come from the browser (Intl.DisplayNames).
 */
export interface CountryData {
  code: CountryCode
  name: string
  currency: string
  /** Fixed demo exchange rate: 1 unit of local currency in USD. */
  usdPerUnit: number
  /** Employer social contributions as a share of gross salary. */
  employerRate: number
  /** Salary instalments a year (Portugal pays 14). */
  instalments: number
  cities: string[]
  mustKnows: string[]
  market?: {
    role: string
    city: string
    median: number
    p25: number
    p75: number
  }
  recommendation?: string
  /** Benefit most similar companies add, monthly, local currency. */
  popularBenefit?: { label: string; monthly: number; adoption: string }
}

const benefit = (code: string, monthly: number, outOfTen: number) => ({
  monthly,
  get label() {
    return t(`country.${code}.benefit` as MessageKey)
  },
  get adoption() {
    return t('country.adoption', { n: outOfTen } as Vars)
  },
})

export const countries: Record<CountryCode, CountryData> = {
  US: {
    code: 'US',
    get name() {
      return countryName('US')
    },
    currency: 'USD',
    usdPerUnit: 1,
    employerRate: 0.0765,
    instalments: 12,
    cities: ['San Francisco', 'New York', 'Austin', 'Seattle', 'Chicago'],
    mustKnows: [],
  },
  GB: {
    code: 'GB',
    get name() {
      return countryName('GB')
    },
    currency: 'GBP',
    usdPerUnit: 1.27,
    employerRate: 0.138,
    instalments: 12,
    cities: ['London', 'Manchester', 'Edinburgh'],
    mustKnows: [],
  },
  PT: {
    code: 'PT',
    get name() {
      return countryName('PT')
    },
    currency: 'EUR',
    usdPerUnit: 1.08,
    employerRate: 0.2375,
    instalments: 14,
    cities: ['Lisbon', 'Porto', 'Braga'],
    get mustKnows() {
      return [t('country.PT.must.1'), t('country.PT.must.2'), t('country.PT.must.3'), t('country.PT.must.4'), t('country.PT.must.5')]
    },
    market: { role: 'Senior Software Engineer', city: 'Lisbon', median: 68_000, p25: 61_000, p75: 76_000 },
    get recommendation() {
      return t('country.PT.recommendation')
    },
    popularBenefit: benefit('PT', 45, 8),
  },
  DE: {
    code: 'DE',
    get name() {
      return countryName('DE')
    },
    currency: 'EUR',
    usdPerUnit: 1.08,
    employerRate: 0.21,
    instalments: 12,
    cities: ['Berlin', 'Munich', 'Hamburg'],
    get mustKnows() {
      return [t('country.DE.must.1'), t('country.DE.must.2'), t('country.DE.must.3'), t('country.DE.must.4')]
    },
    market: { role: 'Senior Software Engineer', city: 'Berlin', median: 82_000, p25: 74_000, p75: 92_000 },
    get recommendation() {
      return t('country.DE.recommendation')
    },
    popularBenefit: benefit('DE', 49, 7),
  },
  BR: {
    code: 'BR',
    get name() {
      return countryName('BR')
    },
    currency: 'BRL',
    usdPerUnit: 0.2,
    employerRate: 0.358,
    instalments: 13,
    cities: ['São Paulo', 'Rio de Janeiro', 'Florianópolis'],
    get mustKnows() {
      return [t('country.BR.must.1'), t('country.BR.must.2'), t('country.BR.must.3'), t('country.BR.must.4')]
    },
    market: { role: 'Senior Software Engineer', city: 'São Paulo', median: 300_000, p25: 260_000, p75: 360_000 },
    get recommendation() {
      return t('country.BR.recommendation')
    },
    popularBenefit: benefit('BR', 1_000, 9),
  },
  IN: {
    code: 'IN',
    get name() {
      return countryName('IN')
    },
    currency: 'INR',
    usdPerUnit: 0.012,
    employerRate: 0.13,
    instalments: 12,
    cities: ['Bengaluru', 'Hyderabad', 'Pune'],
    get mustKnows() {
      return [t('country.IN.must.1'), t('country.IN.must.2'), t('country.IN.must.3')]
    },
    market: { role: 'Senior Software Engineer', city: 'Bengaluru', median: 3_600_000, p25: 3_000_000, p75: 4_500_000 },
    get recommendation() {
      return t('country.IN.recommendation')
    },
    popularBenefit: benefit('IN', 2_500, 8),
  },
  CA: {
    code: 'CA',
    get name() {
      return countryName('CA')
    },
    currency: 'CAD',
    usdPerUnit: 0.73,
    employerRate: 0.1,
    instalments: 12,
    cities: ['Toronto', 'Vancouver', 'Montréal'],
    get mustKnows() {
      return [t('country.CA.must.1'), t('country.CA.must.2'), t('country.CA.must.3')]
    },
    market: { role: 'Senior Software Engineer', city: 'Toronto', median: 150_000, p25: 135_000, p75: 170_000 },
    get recommendation() {
      return t('country.CA.recommendation')
    },
    popularBenefit: benefit('CA', 180, 9),
  },
  NG: {
    code: 'NG',
    get name() {
      return countryName('NG')
    },
    currency: 'NGN',
    usdPerUnit: 0.00065,
    employerRate: 0.1,
    instalments: 12,
    cities: ['Lagos', 'Abuja'],
    get mustKnows() {
      return [t('country.NG.must.1')]
    },
  },
}

/** Countries offered in the work-country select, in display order. */
export const workCountries: CountryCode[] = ['US', 'GB', 'PT', 'DE', 'BR', 'IN', 'CA', 'NG']
