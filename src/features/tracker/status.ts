/**
 * One hire state machine, used everywhere (tracker, Maria's view, directory).
 *
 * draft → submitted → in_review → (changes_requested → submitted) → contract_ready
 * → approved_by_customer → sent_to_employee → signed → onboarding → active
 * cancelled is reachable from any state before active.
 */
import type { CountryCode } from '../../config/flags'
import { customer } from '../../config/flags'
import { findPerson } from '../../data/people'
import { addBusinessDays, formatDate, parseDate, toISODate } from '../../lib/dates'
import { estimateCost } from '../quote/estimateCost'
import { TASK_COUNT, tasksLeft } from '../employee/tasks'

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

export const STATUS: Record<HireStatus, StatusInfo> = {
  draft: {
    label: 'Draft',
    description: 'The hire is being prepared and goes through your approval chain before Pebl sees it.',
    owner: 'you',
    expected: 'Until your approvers sign off',
    businessDays: 0,
  },
  submitted: {
    label: 'Submitted',
    description: 'Pebl has the hire and is starting its compliance review.',
    owner: 'pebl',
    expected: 'A few minutes',
    businessDays: 0,
  },
  in_review: {
    label: 'Pebl review',
    description: 'Pebl checks the terms against local law and drafts the employment contract.',
    owner: 'pebl',
    expected: 'About 2 business days',
    businessDays: 2,
  },
  changes_requested: {
    label: 'Changes requested',
    description: 'Pebl needs a change before drafting the contract. The reason is shown with the request.',
    owner: 'you',
    expected: 'Until you reply',
    businessDays: 0,
  },
  contract_ready: {
    label: 'Contract ready',
    description: 'The employment contract is ready for you to check and approve.',
    owner: 'you',
    expected: 'Usually the same day',
    businessDays: 1,
  },
  approved_by_customer: {
    label: 'Approved by you',
    description: 'You approved the contract. Pebl sends it to {name} once the deposit is paid.',
    owner: 'pebl',
    expected: 'Same day',
    businessDays: 0,
  },
  sent_to_employee: {
    label: 'Sent to {name}',
    description: '{name} has the contract and a welcome pack to review and sign.',
    owner: 'employee',
    expected: 'Usually 1 to 2 business days',
    businessDays: 2,
  },
  signed: {
    label: 'Signed',
    description: '{name} signed. Pebl registers the employment with social security and payroll.',
    owner: 'pebl',
    expected: 'About 1 business day',
    businessDays: 1,
  },
  onboarding: {
    label: 'Onboarding',
    description: '{name} completes the onboarding checklist. Pebl sets up payroll and benefits.',
    owner: 'employee',
    expected: 'Until the start date',
    businessDays: 3,
  },
  active: {
    label: 'Active',
    description: '{name} is employed through Pebl and paid on local payroll.',
    owner: 'none',
    expected: 'Done',
    businessDays: 0,
  },
  cancelled: {
    label: 'Cancelled',
    description: 'This hire was cancelled. Nothing further will happen.',
    owner: 'none',
    expected: 'Closed',
    businessDays: 0,
  },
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
  /** Person ids who approved in the customer's own approval chain. */
  approvedBy: string[]
  /** Onboarding tasks the employee has completed in her view (ids from EMPLOYEE_TASKS). */
  tasksDone: string[]
  history: { status: HireStatus; at: string }[]
}

export function hireName(h: Hire): string {
  return `${h.firstName} ${h.lastName}`
}

export function statusLabel(status: HireStatus, firstName = 'employee'): string {
  return STATUS[status].label.replace('{name}', firstName)
}

export function statusDescription(status: HireStatus, firstName = 'the employee'): string {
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

export function approvalChain(h: Pick<Hire, 'country' | 'salary' | 'includePopularBenefit'>) {
  const usd = estimateCost(h.country, h.salary, { includePopularBenefit: h.includePopularBenefit }).usd.annualTotal
  const rule = customer.approvalRules.find((r) => usd > r.thresholdUsd)
  if (!rule) return { rule: undefined, approvers: [] as { personId: string; role: string }[] }
  return { rule, approvers: rule.approvers }
}

export function nextApprover(h: Hire) {
  return approvalChain(h).approvers.find((a) => !h.approvedBy.includes(a.personId))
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
      label: 'Waiting on you: pay deposit',
      detail: `Pebl sends the contract to ${h.firstName} as soon as the deposit arrives.`,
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
      if (!next) return { owner: 'you', text: 'Waiting on you: submit' }
      const person = findPerson(next.personId)
      return next.personId === 'priya-shah'
        ? { owner: 'you', text: 'Waiting on you: final approval' }
        : { owner: 'you', text: `Waiting on ${person?.name} (${next.role})` }
    }
    case 'changes_requested':
      return { owner: 'you', text: 'Waiting on you: reply to Pebl' }
    case 'contract_ready':
      return { owner: 'you', text: 'Waiting on you: approve contract' }
    case 'sent_to_employee':
      return { owner: 'employee', text: `Waiting on ${h.firstName}: sign contract` }
    case 'signed':
    case 'onboarding': {
      const left = tasksLeft(h.tasksDone)
      if (left > 0) return { owner: 'employee', text: `Waiting on ${h.firstName}: ${left} of ${TASK_COUNT} tasks left` }
      return h.status === 'signed' ? { owner: 'pebl', text: 'Waiting on Pebl' } : { owner: 'none', text: 'Ready for day one' }
    }
    case 'active':
      return { owner: 'none', text: 'Complete' }
    case 'cancelled':
      return { owner: 'none', text: 'Cancelled' }
    default:
      return { owner: 'pebl', text: 'Waiting on Pebl' }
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
  if (h.status === 'active') return { atRisk: false, label: 'Started', reason: `Started on ${start}.` }
  if (h.status === 'cancelled') return { atRisk: false, label: 'Cancelled', reason: 'No start date.' }

  const blocker = blockerFor(h)
  if (blocker) {
    return {
      atRisk: true,
      label: 'Start date at risk',
      reason: `Deposit unpaid. Pay it today to keep ${start}. Each day it waits moves the contract back a day.`,
    }
  }

  const projected = addBusinessDays(now, remainingBusinessDays(h.status))
  if (toISODate(projected) > h.startDate) {
    return {
      atRisk: true,
      label: 'Start date at risk',
      reason: `At the usual pace ${h.firstName} is ready by ${formatDate(projected)}, after the ${start} start.`,
    }
  }
  return { atRisk: false, label: 'On track', reason: `On track for ${start}. Ready by ${formatDate(projected)} at the usual pace.` }
}

/** When advancing time, how far the demo clock moves. */
export function clockAfter(h: Hire, now: string): string {
  if (h.status === 'onboarding') return `${h.startDate}T09:00:00Z`
  const days = STATUS[h.status].businessDays
  if (days === 0) return new Date(parseDate(now).getTime() + 20 * 60 * 1000).toISOString()
  const d = addBusinessDays(now, days)
  d.setUTCHours(10, 15, 0, 0)
  return d.toISOString()
}
