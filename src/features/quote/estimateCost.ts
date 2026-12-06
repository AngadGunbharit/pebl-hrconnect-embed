import type { CountryCode } from '../../config/flags'
import { countries } from '../../data/countries'

/** Pebl's published starting price. Illustrative for this demo. */
export const PEBL_FEE_USD_MONTHLY = 399

export interface CostOptions {
  /** Add the benefit most similar companies add in this country. */
  includePopularBenefit?: boolean
}

export interface CostEstimate {
  currency: string
  /** Fixed demo rate: 1 unit of local currency in USD. */
  usdPerUnit: number
  instalments: number
  instalmentAmount: number
  /** Annual figures, local currency. */
  gross: number
  employerContributions: number
  benefits: number
  peblFee: number
  annualTotal: number
  monthlyTotal: number
  usd: { annualTotal: number; monthlyTotal: number }
}

/**
 * Pure function: estimate the cost of employing someone through Pebl.
 * Figures are illustrative, not Pebl pricing.
 */
export function estimateCost(country: CountryCode, annualSalary: number, options: CostOptions = {}): CostEstimate {
  const c = countries[country]
  const salary = Math.max(0, annualSalary || 0)

  const gross = salary
  const employerContributions = round(salary * c.employerRate)
  const benefits = options.includePopularBenefit && c.popularBenefit ? c.popularBenefit.monthly * 12 : 0
  const peblFee = round((PEBL_FEE_USD_MONTHLY * 12) / c.usdPerUnit)
  const annualTotal = gross + employerContributions + benefits + peblFee
  const monthlyTotal = round(annualTotal / 12)

  return {
    currency: c.currency,
    usdPerUnit: c.usdPerUnit,
    instalments: c.instalments,
    instalmentAmount: round(gross / c.instalments),
    gross,
    employerContributions,
    benefits,
    peblFee,
    annualTotal,
    monthlyTotal,
    usd: {
      annualTotal: round(annualTotal * c.usdPerUnit),
      monthlyTotal: round(monthlyTotal * c.usdPerUnit),
    },
  }
}

function round(n: number): number {
  return Math.round(n)
}

/** What was shared with Finance: the numbers as quoted at that moment, not a live recalculation. */
export interface QuoteSnapshot {
  id: string
  sharedWith: string
  sharedAt: string
  country: CountryCode
  salary: number
  includePopularBenefit: boolean
  currency: string
  monthlyTotal: number
  annualTotal: number
  usdAnnualTotal: number
  usdPerUnit: number
}
