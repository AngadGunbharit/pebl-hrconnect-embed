/**
 * Hiring feasibility in three outcomes, not yes/no.
 * One pure function, used on the instant answer, the hire flow's review step and the assisted-country banner.
 * Illustrative rules for this demo; not legal advice.
 */
import { countryConfig, customer, type CountryCode } from '../../config/flags'
import { countries } from '../../data/countries'
import { addBusinessDays, toISODate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'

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
  const name = inputs.firstName ?? 'This hire'
  const lead = cfg.earliestStartBusinessDays ?? 10
  const base = toISODate(addBusinessDays(inputs.now, lead))
  const reviewReasons: string[] = []
  const conditions: Feasibility['conditions'] = []
  let earliest: Feasibility['earliest'] = { from: base }

  // ── Specialist review: assisted countries and visa sponsorship ──
  if (cfg.mode === 'assisted') {
    reviewReasons.push(`Pebl completes hires in ${c.name} with a specialist. Expect ${ASSISTED_EXTRA_DAYS.min} to ${ASSISTED_EXTRA_DAYS.max} business days.`)
    earliest = {
      from: toISODate(addBusinessDays(inputs.now, lead + ASSISTED_EXTRA_DAYS.min)),
      to: toISODate(addBusinessDays(inputs.now, lead + ASSISTED_EXTRA_DAYS.max)),
    }
  }
  if (inputs.rightToWork === 'sponsor') {
    reviewReasons.push(
      `${name === 'This hire' ? 'This hire needs' : `${name} needs`} visa sponsorship. Pebl's immigration team handles the work permit, which adds ${SPONSORSHIP_WEEKS.min} to ${SPONSORSHIP_WEEKS.max} weeks.`,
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
            issue: `Probation over 90 days (${probation} days) is allowed only for senior or technical roles.`,
            fix: `"${inputs.title}" qualifies. Keep the job description senior: Pebl checks it in review.`,
          }
        : {
            issue: `Probation over 90 days needs a senior or technical role.`,
            fix: 'Use 90 days, or update the title if the role really is senior.',
          },
    )
  }
  if (c.market && inputs.salary && inputs.salary < c.market.median * (1 - BELOW_MEDIAN_THRESHOLD)) {
    const pct = Math.round(((c.market.median - inputs.salary) / c.market.median) * 100)
    conditions.push({
      issue: `${formatMoney(inputs.salary, c.currency)} is ${pct}% below the ${c.market.city} median of ${formatMoney(c.market.median, c.currency)} for this role.`,
      fix: `It's lawful. To win the candidate, similar companies offer close to ${formatMoney(c.market.median, c.currency)}.`,
    })
  }

  const tier: FeasibilityTier = reviewReasons.length ? 'specialist' : conditions.length ? 'conditions' : 'eligible'
  const meetsRequest = inputs.requestedStart ? inputs.requestedStart >= earliest.from : null

  return {
    tier,
    label: tier === 'eligible' ? 'Eligible' : tier === 'conditions' ? 'Eligible with conditions' : 'Specialist review needed',
    summary:
      tier === 'eligible'
        ? `Pebl can hire in ${c.name} on these terms. Nothing stands in the way.`
        : tier === 'conditions'
          ? `You can hire. Check ${conditions.length === 1 ? 'one thing' : `${conditions.length} things`} first.`
          : 'A Pebl specialist will review this hire. Here is the timing to plan around.',
    conditions,
    reviewReasons,
    earliest,
    meetsRequest,
  }
}
