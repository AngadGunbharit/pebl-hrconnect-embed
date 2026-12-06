/**
 * Hiring feasibility in three outcomes, not yes/no.
 * One pure function, used on the instant answer, the hire flow's review step and the assisted-country banner.
 * Illustrative rules for this demo; not legal advice.
 */
import { countryConfig, customer, type CountryCode } from '../../config/flags'
import { countries } from '../../data/countries'
import { addBusinessDays, toISODate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { t, tp } from '../../i18n'

export type FeasibilityTier = 'eligible' | 'conditions' | 'specialist'

export interface FeasibilityInputs {
  /** Demo clock: earliest start counts from here. */
  now: string
  salary?: number
  title?: string
  probationDays?: number
  /** 'citizen' | 'permit' | 'sponsor' */
  rightToWork?: string
  /** The date the customer hopes for, e.g. the CEO's March 1. */
  requestedStart?: string
  firstName?: string
  /** Market intelligence (future concept, M4). Off in the MVP: no pay benchmark is applied. */
  marketInsights?: boolean
}

export interface Feasibility {
  tier: FeasibilityTier
  label: string
  summary: string
  /** Amber: what to check, each with a fix. */
  conditions: { issue: string; fix: string }[]
  /** Blue: why a specialist reviews it. */
  reviewReasons: string[]
  /** Earliest start: a single date, or a range when a specialist is involved. */
  earliest: { from: string; to?: string }
  /** Can the requested start still happen? null when no date was requested. */
  meetsRequest: boolean | null
}

export const SENIOR_TITLE = /\b(senior|staff|principal|lead|head|director)\b/i

/** Visa sponsorship adds 4 to 8 weeks to the earliest start. */
export const SPONSORSHIP_WEEKS = { min: 4, max: 8 }
/** Assisted countries: a specialist completes the hire in 5 to 7 business days, before the usual lead time. */
const ASSISTED_EXTRA_DAYS = { min: 5, max: 7 }
const BELOW_MEDIAN_THRESHOLD = 0.05

const plusDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return toISODate(d)
}

export function assessFeasibility(country: CountryCode, inputs: FeasibilityInputs): Feasibility {
  const cfg = countryConfig[country]
  const c = countries[country]
  const lead = cfg.earliestStartBusinessDays ?? 10
  const base = toISODate(addBusinessDays(inputs.now, lead))
  const reviewReasons: string[] = []
  const conditions: Feasibility['conditions'] = []
  let earliest: Feasibility['earliest'] = { from: base }

  // ── Specialist review: assisted countries and visa sponsorship ──
  if (cfg.mode === 'assisted') {
    reviewReasons.push(t('feas.assisted', { country: c.name, ...ASSISTED_EXTRA_DAYS }))
    earliest = {
      from: toISODate(addBusinessDays(inputs.now, lead + ASSISTED_EXTRA_DAYS.min)),
      to: toISODate(addBusinessDays(inputs.now, lead + ASSISTED_EXTRA_DAYS.max)),
    }
  }
  if (inputs.rightToWork === 'sponsor') {
    reviewReasons.push(
      inputs.firstName
        ? t('feas.sponsorNamed', { name: inputs.firstName, ...SPONSORSHIP_WEEKS })
        : t('feas.sponsorUnnamed', SPONSORSHIP_WEEKS),
    )
    earliest = { from: plusDays(base, SPONSORSHIP_WEEKS.min * 7), to: plusDays(base, SPONSORSHIP_WEEKS.max * 7) }
  }

  // ── Conditions: lawful, with something to check ──
  const probationField = cfg.fields.find((f) => f.id === 'probationDays')
  const probation = inputs.probationDays ?? customer.policyDefaults.probationDays
  if (probationField?.kind === 'number' && probation > 90 && (probationField.max?.value ?? 0) > 90) {
    conditions.push(
      inputs.title && SENIOR_TITLE.test(inputs.title)
        ? {
            issue: t('feas.probSeniorIssue', { days: probation }),
            fix: t('feas.probSeniorFix', { title: inputs.title }),
          }
        : {
            issue: t('feas.probJuniorIssue'),
            fix: t('feas.probJuniorFix'),
          },
    )
  }
  if (inputs.marketInsights && c.market && inputs.salary && inputs.salary < c.market.median * (1 - BELOW_MEDIAN_THRESHOLD)) {
    const pct = Math.round(((c.market.median - inputs.salary) / c.market.median) * 100)
    conditions.push({
      issue: t('feas.payIssue', { amount: formatMoney(inputs.salary, c.currency), pct, city: c.market.city, median: formatMoney(c.market.median, c.currency) }),
      fix: t('feas.payFix', { median: formatMoney(c.market.median, c.currency) }),
    })
  }

  const tier: FeasibilityTier = reviewReasons.length ? 'specialist' : conditions.length ? 'conditions' : 'eligible'
  const meetsRequest = inputs.requestedStart ? inputs.requestedStart >= earliest.from : null

  return {
    tier,
    label: t(tier === 'eligible' ? 'feas.eligible' : tier === 'conditions' ? 'feas.conditions' : 'feas.specialist'),
    summary:
      tier === 'eligible'
        ? t('feas.eligibleSummary', { country: c.name })
        : tier === 'conditions'
          ? tp('feas.conditionsSummary', conditions.length)
          : t('feas.specialistSummary'),
    conditions,
    reviewReasons,
    earliest,
    meetsRequest,
  }
}
