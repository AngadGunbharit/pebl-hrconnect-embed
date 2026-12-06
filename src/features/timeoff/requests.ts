/**
 * Time-off requests for EOR employees. Pure helpers: entitlement, balance, validation.
 * Entitlement comes from company policy, never below the country's legal floor.
 */
import { countryConfig, customer } from '../../config/flags'
import { formatDate, parseDate } from '../../lib/dates'
import type { Hire } from '../tracker/status'
import { t } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

export interface TimeOffRequest {
  id: string
  personId: string
  from: string
  to: string
  days: number
  type: 'Annual leave'
  /** The manager's decision in HRConnect (or by email link). */
  status: 'pending' | 'approved' | 'declined'
  /** Pebl's confirmation in local payroll, a separate step after the manager approves. */
  payrollConfirmedAt?: string
  /** Where approval happens: in HRConnect (time_off_sync on) or by email link from Pebl (off). */
  channel: 'hrconnect' | 'email'
  approverId: string
  requestedAt: string
  decidedAt?: string
}

/** Working days between two dates, inclusive, Monday to Friday. */
export function countWorkingDays(from: string, to: string): number {
  if (!from || !to || to < from) return 0
  const d = parseDate(from)
  const end = parseDate(to)
  let n = 0
  while (d <= end) {
    const day = d.getUTCDay()
    if (day !== 0 && day !== 6) n++
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return n
}

export function legalFloor(hire: Hire): number {
  const f = countryConfig[hire.country].fields.find((x) => x.id === 'annualLeaveDays')
  return f?.kind === 'number' ? f.min?.value ?? 0 : 0
}

/** Company policy (25 days), never below the legal floor (22 in Portugal). */
export function entitlement(hire: Hire): { days: number; source: 'policy' | 'legal' } {
  const floor = legalFloor(hire)
  const agreed = Number(hire.terms.annualLeaveDays ?? customer.policyDefaults.annualLeaveDays)
  return agreed >= floor ? { days: agreed, source: agreed === customer.policyDefaults.annualLeaveDays ? 'policy' : 'legal' } : { days: floor, source: 'legal' }
}

export function balance(hire: Hire, requests: TimeOffRequest[]) {
  const mine = requests.filter((r) => r.personId === hire.id)
  const approved = mine.filter((r) => r.status === 'approved').reduce((s, r) => s + r.days, 0)
  const pending = mine.filter((r) => r.status === 'pending').reduce((s, r) => s + r.days, 0)
  const total = entitlement(hire).days
  return { total, approved, pending, available: total - approved - pending, remaining: total - approved }
}

export function validateRequest(hire: Hire, requests: TimeOffRequest[], from: string, to: string): string | undefined {
  if (!from || !to) return t('leave.pickDays')
  if (from < hire.startDate) return t('leave.fromFirstDay', { date: formatDate(hire.startDate) })
  if (to < from) return t('leave.lastAfterFirst')
  const days = countWorkingDays(from, to)
  if (days === 0) return t('leave.weekend')
  const clash = overlapping(hire, requests, from, to)
  if (clash) return t('leave.overlap', { from: formatDate(clash.from), to: formatDate(clash.to) })
  const { available } = balance(hire, requests)
  if (days > available) return t('leave.notEnough', { available, days })
  return undefined
}

/** A pending or approved request of hers that shares at least one day with from..to. */
export function overlapping(hire: Hire, requests: TimeOffRequest[], from: string, to: string): TimeOffRequest | undefined {
  return requests.find((r) => r.personId === hire.id && r.status !== 'declined' && r.from <= to && from <= r.to)
}

/** Consultant tip, illustrative: leave in the year of hire in Portugal. */
export const portugalAccrualTip = () => t('leave.ptTip')

/** Leave types are stored in English ("Vacation") and shown in the current language. */
export const leaveTypeLabel = (type: string) => t(`leave.${type}` as MessageKey)
