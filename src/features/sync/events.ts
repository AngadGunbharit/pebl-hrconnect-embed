/**
 * Integration health: every change Pebl makes is delivered to HRConnect as an event.
 *
 * Product rules this file enforces:
 * - HRConnect never shows a hire status Pebl hasn't delivered (see confirmedHire).
 * - Events are delivered in order: after one fails, later ones wait in a queue behind it.
 * - Retrying is safe to repeat: each event has a stable id, so a duplicate changes nothing.
 */
import type { TimeOffRequest } from '../timeoff/requests'
import { EMPLOYEE_TASKS } from '../employee/tasks'
import { statusLabel, type Hire, type HireStatus } from '../tracker/status'

export type SyncEventStatus = 'delivered' | 'failed' | 'queued'

export interface SyncEvent {
  id: string
  /** Technical name, shown small for engineers. */
  name: 'hire.submitted' | 'hire.status_changed' | 'onboarding.task_completed' | 'time_off.requested' | 'time_off.approved' | 'time_off.declined'
  /** Plain-language description, what Priya reads. */
  label: string
  at: string
  status: SyncEventStatus
  attempts: number
  deliveredAt?: string
  /** For hire status events: the move this event carries. */
  hireFrom?: HireStatus
  hireTo?: HireStatus
  requestId?: string
}

export interface SyncState {
  /** Demo control: the next event fails to reach HRConnect. */
  failNext: boolean
  events: SyncEvent[]
}

export const initialSync: SyncState = { failNext: false, events: [] }

const PLAIN: Partial<Record<HireStatus, (first: string) => string>> = {
  submitted: (n) => `${n}'s hire was sent to Pebl`,
  in_review: (n) => `Pebl started reviewing ${n}'s hire`,
  contract_ready: (n) => `${n}'s contract is ready for your approval`,
  approved_by_customer: (n) => `You approved ${n}'s contract`,
  sent_to_employee: (n) => `Contract sent to ${n}`,
  signed: (n) => `${n} signed the contract`,
  onboarding: (n) => `${n} finished all onboarding tasks`,
  active: (n) => `${n} started work`,
  cancelled: (n) => `${n}'s hire was cancelled`,
}

interface Snapshot {
  now: string
  hire: Hire | null
  timeOffRequests: TimeOffRequest[]
  sync: SyncState
}

/** Compare state before and after an action and record what HRConnect needs to hear about. */
export function recordSync<S extends Snapshot>(prev: S, next: S): S {
  const drafts: Omit<SyncEvent, 'id' | 'status' | 'attempts' | 'at'>[] = []
  const a = prev.hire
  const b = next.hire

  if (b && a?.id === b.id) {
    const newTasks = b.tasksDone.filter((t) => !a.tasksDone.includes(t))
    for (const t of newTasks) {
      const task = EMPLOYEE_TASKS.find((x) => x.id === t)
      drafts.push({ name: 'onboarding.task_completed', label: `${b.firstName} completed: ${task?.label ?? t}` })
    }
    if (a.status !== b.status && b.status !== 'draft') {
      drafts.push({
        name: b.status === 'submitted' ? 'hire.submitted' : 'hire.status_changed',
        label: PLAIN[b.status]?.(b.firstName) ?? `${b.firstName}'s hire: ${statusLabel(b.status, b.firstName)}`,
        hireFrom: a.status,
        hireTo: b.status,
      })
    }
  }

  // Time off moves through HRConnect only when Time off sync is on.
  for (const r of next.timeOffRequests) {
    if (r.channel !== 'hrconnect') continue
    const before = prev.timeOffRequests.find((x) => x.id === r.id)
    const who = b?.firstName ?? 'Employee'
    if (!before) drafts.push({ name: 'time_off.requested', label: `${who} requested ${r.days} days off`, requestId: r.id })
    else if (before.status === 'pending' && r.status !== 'pending')
      drafts.push({
        name: r.status === 'approved' ? 'time_off.approved' : 'time_off.declined',
        label: `${who}'s ${r.days} days off ${r.status === 'approved' ? 'approved' : 'declined'}`,
        requestId: r.id,
      })
  }

  if (drafts.length === 0) return next

  let { failNext, events } = next.sync
  for (const d of drafts) {
    const blocked = events.some((e) => e.status !== 'delivered')
    const status: SyncEventStatus = blocked ? 'queued' : failNext ? 'failed' : 'delivered'
    if (status === 'failed') failNext = false
    events = [
      ...events,
      {
        ...d,
        id: `evt_${1040 + events.length}`,
        at: next.now,
        status,
        attempts: status === 'queued' ? 0 : 1,
        deliveredAt: status === 'delivered' ? next.now : undefined,
      },
    ]
  }
  return { ...next, sync: { failNext, events } }
}

/** Retry a failed event. It succeeds, and everything queued behind it catches up. Safe to call twice. */
export function retrySync(sync: SyncState, id: string, now: string): SyncState {
  const i = sync.events.findIndex((e) => e.id === id)
  if (i < 0 || sync.events[i].status !== 'failed') return sync
  return {
    ...sync,
    events: sync.events.map((e, j) =>
      j < i || e.status === 'delivered' ? e : { ...e, status: 'delivered', attempts: e.attempts + 1, deliveredAt: now },
    ),
  }
}

/** The first event that hasn't reached HRConnect, if any. */
export function firstUndelivered(sync: SyncState): SyncEvent | undefined {
  return sync.events.find((e) => e.status !== 'delivered')
}

/**
 * The hire as HRConnect knows it: the last status Pebl delivered.
 * While a status event is stuck, HRConnect keeps showing the status before it.
 */
export function confirmedHire(hire: Hire | null, sync: SyncState): Hire | null {
  if (!hire) return hire
  const stuck = sync.events.find((e) => e.status !== 'delivered' && e.hireFrom)
  if (!stuck?.hireFrom) return hire
  const cut = hire.history.findIndex((h, i) => h.status === stuck.hireTo && i > 0 && hire.history[i - 1].status === stuck.hireFrom)
  return {
    ...hire,
    status: stuck.hireFrom,
    history: cut > 0 ? hire.history.slice(0, cut) : hire.history,
  }
}

export type SyncLineState = { kind: 'synced'; at: string } | { kind: 'delayed' } | { kind: 'none' }

/** Status line for the hire record: latest delivered hire event, or delayed. */
export function hireSyncState(sync: SyncState): SyncLineState {
  const hireEvents = sync.events.filter((e) => e.name.startsWith('hire.') || e.name.startsWith('onboarding.'))
  if (hireEvents.some((e) => e.status !== 'delivered')) return { kind: 'delayed' }
  const last = hireEvents[hireEvents.length - 1]
  return last?.deliveredAt ? { kind: 'synced', at: last.deliveredAt } : { kind: 'none' }
}

/** Status line for one time-off request. */
export function requestSyncState(sync: SyncState, requestId: string): SyncLineState {
  const events = sync.events.filter((e) => e.requestId === requestId)
  if (events.some((e) => e.status !== 'delivered')) return { kind: 'delayed' }
  const last = events[events.length - 1]
  return last?.deliveredAt ? { kind: 'synced', at: last.deliveredAt } : { kind: 'none' }
}
