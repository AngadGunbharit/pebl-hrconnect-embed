import type { CountryCode } from '../config/flags'

/**
 * Descriptive country data for the demo. All figures are illustrative, not
 * Pebl pricing and not legal advice. Legal limits live in config/flags.ts.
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

export const countries: Record<CountryCode, CountryData> = {
  US: {
    code: 'US',
    name: 'United States',
    currency: 'USD',
    usdPerUnit: 1,
    employerRate: 0.0765,
    instalments: 12,
    cities: ['San Francisco', 'New York', 'Austin', 'Seattle', 'Chicago'],
    mustKnows: [],
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    currency: 'GBP',
    usdPerUnit: 1.27,
    employerRate: 0.138,
    instalments: 12,
    cities: ['London', 'Manchester', 'Edinburgh'],
    mustKnows: [],
  },
  PT: {
    code: 'PT',
    name: 'Portugal',
    currency: 'EUR',
    usdPerUnit: 1.08,
    employerRate: 0.2375,
    instalments: 14,
    cities: ['Lisbon', 'Porto', 'Braga'],
    mustKnows: [
      'Salary is paid in 14 instalments: 12 monthly payments plus holiday and Christmas allowances.',
      'Employer social security is about 23.75% of gross salary.',
      'At least 22 working days of paid annual leave.',
      'Probation is typically 90 days, and up to 180 days for senior technical roles.',
      'Earliest start is about 10 business days after you submit.',
    ],
    market: { role: 'Senior Software Engineer', city: 'Lisbon', median: 68_000, p25: 61_000, p75: 76_000 },
    recommendation:
      'Software companies of 200 to 500 people hiring senior engineers in Lisbon usually offer €64,000 to €72,000, add private health insurance, and use 90-day probation.',
    popularBenefit: { label: 'Private health insurance', monthly: 45, adoption: '8 in 10 similar companies' },
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    currency: 'EUR',
    usdPerUnit: 1.08,
    employerRate: 0.21,
    instalments: 12,
    cities: ['Berlin', 'Munich', 'Hamburg'],
    mustKnows: [
      'Employer social contributions are about 21% of gross salary.',
      'At least 20 working days of paid leave on a 5-day week. Most employers give 28 to 30.',
      'Probation is capped at 6 months.',
      'Earliest start is about 10 business days after you submit.',
    ],
    market: { role: 'Senior Software Engineer', city: 'Berlin', median: 82_000, p25: 74_000, p75: 92_000 },
    recommendation:
      'Similar companies hiring senior engineers in Berlin usually offer €78,000 to €90,000 and 28 days of leave.',
    popularBenefit: { label: 'Public transport pass', monthly: 49, adoption: '7 in 10 similar companies' },
  },
  BR: {
    code: 'BR',
    name: 'Brazil',
    currency: 'BRL',
    usdPerUnit: 0.2,
    employerRate: 0.358,
    instalments: 13,
    cities: ['São Paulo', 'Rio de Janeiro', 'Florianópolis'],
    mustKnows: [
      'Salary is paid in 13 instalments, including the 13th salary in December.',
      'Employer contributions, including FGTS, are about 36% of gross salary.',
      '30 calendar days of paid vacation, plus a one-third vacation bonus.',
      'Trial period is capped at 90 days.',
    ],
    market: { role: 'Senior Software Engineer', city: 'São Paulo', median: 300_000, p25: 260_000, p75: 360_000 },
    recommendation: 'Similar companies in São Paulo add meal vouchers and private health plans for every employee.',
    popularBenefit: { label: 'Meal vouchers', monthly: 1_000, adoption: '9 in 10 similar companies' },
  },
  IN: {
    code: 'IN',
    name: 'India',
    currency: 'INR',
    usdPerUnit: 0.012,
    employerRate: 0.13,
    instalments: 12,
    cities: ['Bengaluru', 'Hyderabad', 'Pune'],
    mustKnows: [
      'Employer provident fund and gratuity are about 13% of gross salary.',
      'Leave rules vary by state. Most require at least 15 working days.',
      'Earliest start is about 8 business days after you submit.',
    ],
    market: { role: 'Senior Software Engineer', city: 'Bengaluru', median: 3_600_000, p25: 3_000_000, p75: 4_500_000 },
    recommendation: 'Similar companies in Bengaluru add group health insurance covering parents.',
    popularBenefit: { label: 'Family health insurance', monthly: 2_500, adoption: '8 in 10 similar companies' },
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    currency: 'CAD',
    usdPerUnit: 0.73,
    employerRate: 0.1,
    instalments: 12,
    cities: ['Toronto', 'Vancouver', 'Montréal'],
    mustKnows: [
      'Employer contributions (CPP, EI, provincial health) are about 10% of gross salary.',
      'Ontario requires at least 2 weeks of vacation.',
      'Earliest start is about 7 business days after you submit.',
    ],
    market: { role: 'Senior Software Engineer', city: 'Toronto', median: 150_000, p25: 135_000, p75: 170_000 },
    recommendation: 'Similar companies in Toronto add extended health and dental coverage.',
    popularBenefit: { label: 'Extended health and dental', monthly: 180, adoption: '9 in 10 similar companies' },
  },
  NG: {
    code: 'NG',
    name: 'Nigeria',
    currency: 'NGN',
    usdPerUnit: 0.00065,
    employerRate: 0.1,
    instalments: 12,
    cities: ['Lagos', 'Abuja'],
    mustKnows: ['A Pebl specialist completes this hire. Expect 5 to 7 business days.'],
  },
}

/** Countries offered in the work-country select, in display order. */
export const workCountries: CountryCode[] = ['US', 'GB', 'PT', 'DE', 'BR', 'IN', 'CA', 'NG']
