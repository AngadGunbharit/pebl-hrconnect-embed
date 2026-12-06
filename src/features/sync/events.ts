/**
 * Integration health: every change Pebl makes is delivered to HRConnect as an event.
 *
 * Product rules this file enforces:
 * - HRConnect never shows a hire status Pebl hasn't delivered (see confirmedHire).
 * - Events are delivered in order: after one fails, later ones wait in a queue behind it.
 * - Retrying is safe to repeat: each event has a stable id, so a duplicate changes nothing.
 */
import type { TimeOffRequest } from '../timeoff/requests'
import { companyTasks, taskLabel } from '../employee/tasks'
import { statusLabel, type Hire, type HireStatus } from '../tracker/status'
import { t, tp, type Vars } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

export type SyncEventStatus = 'delivered' | 'failed' | 'queued'

export interface SyncEvent {
  id: string
  /** Technical name, shown small for engineers. */
  name:
    | 'hire.submitted'
    | 'hire.status_changed'
    | 'onboarding.task_completed'
    | 'onboarding.company_task_completed'
    | 'time_off.requested'
    | 'time_off.approved'
    | 'time_off.declined'
    | 'time_off.payroll_confirmed'
  /** Plain-language description, what Priya reads: a dictionary key, shown in the current language (eventLabel). */
  text: { key: MessageKey; vars?: Vars; taskId?: string }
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

/** Statuses with their own sentence in the event log (sync.<status>); the rest use sync.statusFallback. */
const PLAIN: HireStatus[] = ['submitted', 'in_review', 'contract_ready', 'approved_by_customer', 'sent_to_employee', 'signed', 'onboarding', 'active', 'cancelled']

/** The event's sentence in the current language. */
export function eventLabel(e: SyncEvent): string {
  const vars: Vars = { ...e.text.vars }
  if (e.text.taskId) vars.task = taskLabel(e.text.taskId)
  if (e.text.key === 'sync.statusFallback' && e.hireTo) vars.status = statusLabel(e.hireTo, String(vars.name))
  if (typeof vars.days === 'number') vars.days = tp('common.days', vars.days)
  if (e.text.key === 'sync.requested' || e.text.key === 'sync.approved' || e.text.key === 'sync.declined' || e.text.key === 'sync.payrollConfirmed')
    vars.name = vars.name === '' ? t('sync.employee') : vars.name
  return t(e.text.key, vars)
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
    for (const id of newTasks) {
      drafts.push({ name: 'onboarding.task_completed', text: { key: 'sync.taskDone', vars: { name: b.firstName }, taskId: id } })
    }
    // Company tasks the employee finishes in her (Pebl) view reach HRConnect as events too.
    // Manager and IT tasks are marked done in HRConnect itself, so there's nothing to deliver.
    const owners = new Map(companyTasks(b.companyTemplate).map((x) => [x.id, x.owner]))
    for (const id of b.companyTasksDone.filter((x) => !a.companyTasksDone.includes(x))) {
      if (owners.get(id) !== 'employee') continue
      drafts.push({ name: 'onboarding.company_task_completed', text: { key: 'sync.taskDone', vars: { name: b.firstName }, taskId: id } })
    }
    if (a.status !== b.status && b.status !== 'draft') {
      drafts.push({
        name: b.status === 'submitted' ? 'hire.submitted' : 'hire.status_changed',
        text: { key: PLAIN.includes(b.status) ? (`sync.${b.status}` as MessageKey) : 'sync.statusFallback', vars: { name: b.firstName } },
        hireFrom: a.status,
        hireTo: b.status,
      })
    }
  }

  // Time off moves through HRConnect only when Time off sync is on.
  for (const r of next.timeOffRequests) {
    if (r.channel !== 'hrconnect') continue
    const before = prev.timeOffRequests.find((x) => x.id === r.id)
    const who = b?.firstName ?? ''
    if (!before) drafts.push({ name: 'time_off.requested', text: { key: 'sync.requested', vars: { name: who, days: r.days } }, requestId: r.id })
    else if (before.status === 'pending' && r.status !== 'pending')
      drafts.push({
        name: r.status === 'approved' ? 'time_off.approved' : 'time_off.declined',
        text: { key: r.status === 'approved' ? 'sync.approved' : 'sync.declined', vars: { name: who, days: r.days } },
        requestId: r.id,
      })
    else if (!before.payrollConfirmedAt && r.payrollConfirmedAt)
      drafts.push({ name: 'time_off.payroll_confirmed', text: { key: 'sync.payrollConfirmed', vars: { name: who, days: r.days } }, requestId: r.id })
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
 * The hire as HRConnect knows it: the last status and task completions Pebl delivered.
 * While an event is stuck, HRConnect keeps showing what was last confirmed before it.
 */
export function confirmedHire(hire: Hire | null, sync: SyncState): Hire | null {
  if (!hire) return hire
  const pending = sync.events.filter((e) => e.status !== 'delivered')
  if (pending.length === 0) return hire
  // Task completions not yet delivered stay "not done" in HRConnect.
  const undeliveredTasks = new Set(pending.filter((e) => e.name.startsWith('onboarding.')).map((e) => e.text.taskId))
  const tasks = {
    tasksDone: hire.tasksDone.filter((x) => !undeliveredTasks.has(x)),
    companyTasksDone: hire.companyTasksDone.filter((x) => !undeliveredTasks.has(x)),
  }
  const stuck = pending.find((e) => e.hireFrom)
  if (!stuck?.hireFrom) return { ...hire, ...tasks }
  const cut = hire.history.findIndex((h, i) => h.status === stuck.hireTo && i > 0 && hire.history[i - 1].status === stuck.hireFrom)
  return {
    ...hire,
    ...tasks,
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
