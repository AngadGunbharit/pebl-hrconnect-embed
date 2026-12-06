/**
 * Simulated AI change request. Deterministic: no model is called.
 *
 * The order of checks is the product rule:
 * 1. Anything that touches employment law is refused, with the reason. Nothing changes.
 * 2. A request that matches a reusable capability gets a drafted change for a person to approve.
 * 3. Anything else goes to a Pebl implementation specialist.
 */
import { countryConfig } from '../../config/flags'
import type { ChangeProposal, CustomerProfile } from '../../data/customers'
import { t } from '../../i18n'

export type ChangeDraft =
  | { kind: 'refused'; reason: string }
  | { kind: 'proposal'; change: ChangeProposal }
  | { kind: 'already'; change: ChangeProposal }
  | { kind: 'unmatched' }

function limit(id: string, side: 'min' | 'max'): number {
  const f = countryConfig.PT.fields.find((x) => x.id === id)
  return f?.kind === 'number' ? f[side]?.value ?? 0 : 0
}

const LEGAL_TERMS = /social security|contribution|minimum (wage|salary)|14 (salary )?(payments|instalments)|instalments|christmas allowance|holiday allowance|contract (template|clause)|notice period|severance|payroll tax/

export function draftChange(text: string, profile: CustomerProfile, applied: boolean): ChangeDraft {
  const q = text.toLowerCase()
  const numbers = (q.match(/\d+/g) ?? []).map(Number)

  if (/leave|vacation|holiday/.test(q) && !/refresher|training/.test(q)) {
    const floor = limit('annualLeaveDays', 'min')
    if (numbers.some((n) => n < floor)) return { kind: 'refused', reason: t('change.refuseLeave', { min: floor }) }
  }
  if (/probation/.test(q)) {
    const max = limit('probationDays', 'max')
    if (numbers.some((n) => n > max)) return { kind: 'refused', reason: t('change.refuseProbation', { max }) }
  }
  if (LEGAL_TERMS.test(q)) return { kind: 'refused', reason: t('change.refuseLegal') }

  const change = profile.change
  if (change.match.every((w) => q.includes(w))) return applied ? { kind: 'already', change } : { kind: 'proposal', change }
  return { kind: 'unmatched' }
}
