/**
 * One hire state machine, used everywhere (tracker, Maria's view, directory).
 *
 * draft → submitted → in_review → (changes_requested → submitted) → contract_ready
 * → approved_by_customer → sent_to_employee → signed → onboarding → active
 * cancelled is reachable from any state before active.
 */
import type { ApprovalRule, CountryCode } from '../../config/flags'
import { customer } from '../../config/flags'
import type { ApprovalStep } from '../../data/customers'
import { findPerson } from '../../data/people'
import { addBusinessDays, formatDate, parseDate, toISODate } from '../../lib/dates'
import { estimateCost } from '../quote/estimateCost'
import { TASK_COUNT, tasksLeft, type PinnedTemplate } from '../employee/tasks'
import { t } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

export type HireStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'changes_requested'
  | 'contract_ready'
  | 'approved_by_customer'
  | 'sent_to_employee'
  | 'signed'
  | 'onboarding'
  | 'active'
  | 'cancelled'

export type Owner = 'you' | 'pebl' | 'employee' | 'none'

export interface StatusInfo {
  label: string
  /** {name} is replaced with the employee's first name. */
  description: string
  owner: Owner
  expected: string
  /** Business days this stage usually takes. Drives "advance time" and start-date risk. */
  businessDays: number
}

/** Text comes from the dictionary (status.<id>.label, .description, .expected), in the current language. */
const info = (id: HireStatus, owner: Owner, businessDays: number): StatusInfo => ({
  owner,
  businessDays,
  get label() {
    return t(`status.${id}.label` as MessageKey)
  },
  get description() {
    return t(`status.${id}.description` as MessageKey)
  },
  get expected() {
    return t(`status.${id}.expected` as MessageKey)
  },
})

export const STATUS: Record<HireStatus, StatusInfo> = {
  draft: info('draft', 'you', 0),
  submitted: info('submitted', 'pebl', 0),
  in_review: info('in_review', 'pebl', 2),
  changes_requested: info('changes_requested', 'you', 0),
  contract_ready: info('contract_ready', 'you', 1),
  approved_by_customer: info('approved_by_customer', 'pebl', 0),
  sent_to_employee: info('sent_to_employee', 'employee', 2),
  signed: info('signed', 'pebl', 1),
  onboarding: info('onboarding', 'employee', 3),
  active: info('active', 'none', 0),
  cancelled: info('cancelled', 'none', 0),
}

/** The happy path, in order. Used for timelines and progress. */
export const HAPPY_PATH: HireStatus[] = [
  'draft',
  'submitted',
  'in_review',
  'contract_ready',
  'approved_by_customer',
  'sent_to_employee',
  'signed',
  'onboarding',
  'active',
]

export interface Hire {
  id: string
  firstName: string
  lastName: string
  personalEmail: string
  title: string
  department: string
  managerId: string
  city: string
  country: CountryCode
  startDate: string
  salary: number
  includePopularBenefit: boolean
  /** Country-specific terms from the schema-driven step (probation, leave, hours...). */
  terms: Record<string, string | number>
  status: HireStatus
  depositPaid: boolean
  /** The customer's approval chain for this hire, set when the draft is saved. */
  approvers: Approver[]
  /** Person ids who approved in the customer's own approval chain. */
  approvedBy: string[]
  /** Pebl employment tasks the employee has completed in her view (ids from EMPLOYEE_TASKS). */
  tasksDone: string[]
  /** The customer's onboarding template, pinned to this hire with its version. */
  companyTemplate: PinnedTemplate
  /** Company onboarding tasks completed. Never affects status, employment or payroll. */
  companyTasksDone: string[]
  history: { status: HireStatus; at: string }[]
}

export function hireName(h: Hire): string {
  return `${h.firstName} ${h.lastName}`
}

export function statusLabel(status: HireStatus, firstName = t('status.employeeFallback')): string {
  return STATUS[status].label.replace('{name}', firstName)
}

export function statusDescription(status: HireStatus, firstName = t('status.theEmployeeFallback')): string {
  return STATUS[status].description.replace(/\{name\}/g, firstName)
}

export function isBefore(a: HireStatus, b: HireStatus): boolean {
  return HAPPY_PATH.indexOf(a) < HAPPY_PATH.indexOf(b)
}

export function hasReached(h: Hire | null, status: HireStatus): boolean {
  if (!h || h.status === 'cancelled') return false
  return HAPPY_PATH.indexOf(h.status) >= HAPPY_PATH.indexOf(status)
}

// ── Approval chain: the customer's own rule, applied automatically ──

export type Approver = { personId: string; role: string }

/** The amount a rule compares, in USD a year: the full cost of employment, or the base salary. */
export function ruleAmountUsd(h: Pick<Hire, 'country' | 'salary' | 'includePopularBenefit'>, basis: ApprovalRule['basis']): number {
  const e = estimateCost(h.country, h.salary, { includePopularBenefit: h.includePopularBenefit })
  return basis === 'base_salary' ? Math.round(h.salary * e.usdPerUnit) : e.usd.annualTotal
}

/**
 * The customer's own approval chain for this hire: the first rule whose range the hire falls in,
 * plus any extra step a configuration change added (a security sign-off, say).
 */
export function approvalChain(
  h: Pick<Hire, 'country' | 'salary' | 'includePopularBenefit'> & { department?: string },
  steps: ApprovalStep[] = [],
): { rule: ApprovalRule | undefined; approvers: Approver[]; amountUsd: number } {
  const rule = customer.approvalRules.find((r) => {
    const usd = ruleAmountUsd(h, r.basis)
    return usd > r.thresholdUsd && (r.maxUsd === undefined || usd <= r.maxUsd)
  })
  const extra: Approver[] = steps
    .filter((s) => s.department === h.department && ruleAmountUsd(h, s.basis) > s.minUsd)
    .map((s) => ({
      personId: s.personId,
      get role() {
        return t(s.roleKey)
      },
    }))
  const base = rule?.approvers ?? []
  return {
    rule,
    approvers: [...extra, ...base.filter((a) => !extra.some((x) => x.personId === a.personId))],
    amountUsd: rule ? ruleAmountUsd(h, rule.basis) : 0,
  }
}

/** The chain was set when the draft was saved, so a configuration change mid-approval doesn't move the goalposts. */
export function nextApprover(h: Hire): Approver | undefined {
  return h.approvers.find((a) => !h.approvedBy.includes(a.personId))
}

// ── Blockers are first-class ──

export interface Blocker {
  code: 'deposit_unpaid'
  /** Always phrased as whose move it is. Never "Pebl is slow". */
  label: string
  detail: string
}

export function blockerFor(h: Hire): Blocker | null {
  if (h.status === 'approved_by_customer' && !h.depositPaid) {
    return {
      code: 'deposit_unpaid',
      label: t('blocker.deposit.label'),
      detail: t('blocker.deposit.detail', { name: h.firstName }),
    }
  }
  return null
}

/** "Waiting on you: approve contract", "Waiting on Pebl", "Waiting on Maria" ... */
export function waitingOn(h: Hire): { owner: Owner; text: string } {
  const blocker = blockerFor(h)
  if (blocker) return { owner: 'you', text: blocker.label }
  switch (h.status) {
    case 'draft': {
      const next = nextApprover(h)
      if (!next) return { owner: 'you', text: t('waiting.youSubmit') }
      const person = findPerson(next.personId)
      return next.personId === 'priya-shah'
        ? { owner: 'you', text: t('waiting.youFinalApproval') }
        : { owner: 'you', text: t('waiting.onPersonRole', { name: person?.name ?? '', role: next.role }) }
    }
    case 'changes_requested':
      return { owner: 'you', text: t('waiting.youReplyPebl') }
    case 'contract_ready':
      return { owner: 'you', text: t('waiting.youApproveContract') }
    case 'sent_to_employee':
      return { owner: 'employee', text: t('waiting.employeeSign', { name: h.firstName }) }
    case 'signed':
    case 'onboarding': {
      const left = tasksLeft(h.tasksDone)
      if (left > 0) return { owner: 'employee', text: t('waiting.employeeTasks', { name: h.firstName, left, total: TASK_COUNT }) }
      return h.status === 'signed' ? { owner: 'pebl', text: t('waiting.pebl') } : { owner: 'none', text: t('waiting.readyDayOne') }
    }
    case 'active':
      return { owner: 'none', text: t('waiting.complete') }
    case 'cancelled':
      return { owner: 'none', text: t('waiting.cancelled') }
    default:
      return { owner: 'pebl', text: t('waiting.pebl') }
  }
}

/** The next status on the happy path, or null if blocked or finished. */
export function nextStatus(h: Hire): HireStatus | null {
  if (h.status === 'changes_requested') return 'submitted'
  if (h.status === 'active' || h.status === 'cancelled') return null
  if (blockerFor(h)) return null
  if (h.status === 'draft' && nextApprover(h)) return null
  return HAPPY_PATH[HAPPY_PATH.indexOf(h.status) + 1] ?? null
}

// ── Start-date risk ──

export interface Risk {
  atRisk: boolean
  label: string
  reason: string
}

/** Business days needed from the current status until the employee is ready to start. */
function remainingBusinessDays(status: HireStatus): number {
  const from = HAPPY_PATH.indexOf(status)
  if (from < 0) return 0
  return HAPPY_PATH.slice(from, HAPPY_PATH.indexOf('active')).reduce((sum, s) => sum + STATUS[s].businessDays, 0)
}

export function startDateRisk(h: Hire, now: string): Risk {
  const start = formatDate(h.startDate)
  if (h.status === 'active') return { atRisk: false, label: t('risk.started'), reason: t('risk.startedOn', { date: start }) }
  if (h.status === 'cancelled') return { atRisk: false, label: t('risk.cancelled'), reason: t('risk.noStart') }

  const blocker = blockerFor(h)
  if (blocker) {
    return {
      atRisk: true,
      label: t('risk.atRisk'),
      reason: t('risk.depositReason', { date: start }),
    }
  }

  const projected = addBusinessDays(now, remainingBusinessDays(h.status))
  if (toISODate(projected) > h.startDate) {
    return {
      atRisk: true,
      label: t('risk.atRisk'),
      reason: t('risk.paceReason', { name: h.firstName, ready: formatDate(projected), date: start }),
    }
  }
  return { atRisk: false, label: t('risk.onTrack'), reason: t('risk.onTrackReason', { date: start, ready: formatDate(projected) }) }
}

/** When advancing time, how far the demo clock moves. */
export function clockAfter(h: Hire, now: string): string {
  // Onboarding ends on the start date, or now if the hire is already late: the clock never runs backwards.
  if (h.status === 'onboarding') return laterOf(`${h.startDate}T09:00:00Z`, now)
  const days = STATUS[h.status].businessDays
  if (days === 0) return new Date(parseDate(now).getTime() + 20 * 60 * 1000).toISOString()
  const d = addBusinessDays(now, days)
  d.setUTCHours(10, 15, 0, 0)
  return d.toISOString()
}

/** The later of two ISO timestamps. */
export function laterOf(a: string, b: string): string {
  return parseDate(a).getTime() >= parseDate(b).getTime() ? a : b
}
