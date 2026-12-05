/**
 * Demo state. Lives in memory and resets on reload (CLAUDE.md §10).
 */
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { customer, type CustomerFlags, type FlagKey } from '../config/flags'
import { DEMO_START } from '../data/company'
import { EMPLOYEE_TASKS, tasksLeft } from '../features/employee/tasks'
import { initialSync, recordSync, retrySync, type SyncState } from '../features/sync/events'
import { countWorkingDays, type TimeOffRequest } from '../features/timeoff/requests'
import { clockAfter, nextApprover, nextStatus, type Hire, type HireStatus } from '../features/tracker/status'

export interface DemoState {
  now: string
  flags: CustomerFlags
  /** First-hire activation done (terms accepted once per company). */
  activated: boolean
  hire: Hire | null
  estimateSharedWith: string | null
  /** Contractors Priya asked Pebl to convert (contractor conversion). */
  conversionsRequested: string[]
  /** EOR employees' time-off requests. */
  timeOffRequests: TimeOffRequest[]
  /** Events delivered from Pebl to HRConnect (integration health). */
  sync: SyncState
}

export const initialState: DemoState = {
  now: DEMO_START,
  flags: { ...customer.flags },
  activated: false,
  hire: null,
  estimateSharedWith: null,
  conversionsRequested: [],
  timeOffRequests: [],
  sync: initialSync,
}

export type Action =
  | { type: 'reset' }
  | { type: 'load'; state: DemoState }
  | { type: 'setFlag'; key: FlagKey; value: boolean }
  | { type: 'saveDraft'; hire: Omit<Hire, 'status' | 'depositPaid' | 'approvedBy' | 'history' | 'tasksDone'> }
  | { type: 'shareEstimate'; personId: string }
  | { type: 'activate'; payDepositNow: boolean }
  | { type: 'approve'; personId: string }
  | { type: 'advance' }
  | { type: 'approveContract' }
  | { type: 'payDeposit' }
  | { type: 'signContract' }
  | { type: 'cancel' }
  | { type: 'completeEmployeeTask'; id: string }
  | { type: 'requestConversion'; contractorId: string }
  | { type: 'requestTimeOff'; from: string; to: string }
  | { type: 'decideTimeOff'; id: string; approve: boolean }
  | { type: 'simulateSyncFailure'; on: boolean }
  | { type: 'retrySync'; id: string }

function moveTo(state: DemoState, hire: Hire, status: HireStatus, at = state.now): DemoState {
  return { ...state, hire: { ...hire, status, history: [...hire.history, { status, at }] } }
}

/** Every action goes through the core reducer, then any change HRConnect must hear about is recorded as a sync event. */
export function reducer(state: DemoState, action: Action): DemoState {
  const next = core(state, action)
  if (action.type === 'reset' || action.type === 'load' || next === state) return next
  return recordSync(state, next)
}

function core(state: DemoState, action: Action): DemoState {
  const hire = state.hire
  switch (action.type) {
    case 'reset':
      return { ...initialState, flags: { ...customer.flags } }
    case 'load':
      return action.state
    case 'setFlag':
      return { ...state, flags: { ...state.flags, [action.key]: action.value } }
    case 'shareEstimate':
      return { ...state, estimateSharedWith: action.personId }
    case 'saveDraft': {
      const base = hire && hire.status === 'draft' ? hire : null
      return {
        ...state,
        hire: {
          ...action.hire,
          status: 'draft',
          depositPaid: base?.depositPaid ?? false,
          approvedBy: [],
          tasksDone: [],
          history: base?.history ?? [{ status: 'draft', at: state.now }],
        },
      }
    }
    case 'activate':
      return {
        ...state,
        activated: true,
        hire: hire ? { ...hire, depositPaid: action.payDepositNow } : hire,
      }
    case 'approve': {
      if (!hire || hire.status !== 'draft') return state
      const approved = { ...hire, approvedBy: [...hire.approvedBy, action.personId] }
      // Once the whole chain has approved, the hire goes to Pebl.
      return nextApprover(approved) ? { ...state, hire: approved } : moveTo(state, approved, 'submitted')
    }
    case 'advance': {
      if (!hire) return state
      if (hire.status === 'draft') {
        const approver = nextApprover(hire)
        return approver ? core(state, { type: 'approve', personId: approver.personId }) : state
      }
      const next = nextStatus(hire)
      if (!next) return state
      const now = clockAfter(hire, state.now)
      // Advancing past signing simulates Maria finishing her onboarding tasks.
      const moved = hire.status === 'signed' || hire.status === 'onboarding' ? { ...hire, tasksDone: EMPLOYEE_TASKS.map((t) => t.id) } : hire
      return moveTo({ ...state, now }, moved, next, now)
    }
    case 'approveContract':
      return hire?.status === 'contract_ready' ? moveTo(state, hire, 'approved_by_customer') : state
    case 'payDeposit': {
      if (!hire) return state
      const paid = { ...hire, depositPaid: true }
      // Paying the deposit releases the blocker: the contract goes straight to the employee.
      return hire.status === 'approved_by_customer'
        ? moveTo(state, paid, 'sent_to_employee')
        : { ...state, hire: paid }
    }
    case 'signContract':
      return hire?.status === 'sent_to_employee' ? moveTo(state, hire, 'signed') : state
    case 'completeEmployeeTask': {
      if (!hire || hire.tasksDone.includes(action.id) || !['signed', 'onboarding'].includes(hire.status)) return state
      const updated = { ...hire, tasksDone: [...hire.tasksDone, action.id] }
      // All tasks done right after signing: Maria is onboarding, ready for day one.
      return hire.status === 'signed' && tasksLeft(updated.tasksDone) === 0 ? moveTo(state, updated, 'onboarding') : { ...state, hire: updated }
    }
    case 'requestConversion':
      return state.conversionsRequested.includes(action.contractorId)
        ? state
        : { ...state, conversionsRequested: [...state.conversionsRequested, action.contractorId] }
    case 'requestTimeOff': {
      if (!hire) return state
      const request: TimeOffRequest = {
        id: `to-${state.timeOffRequests.length + 1}`,
        personId: hire.id,
        from: action.from,
        to: action.to,
        days: countWorkingDays(action.from, action.to),
        type: 'Annual leave',
        status: 'pending',
        // With Time off sync on, the manager approves in HRConnect; otherwise Pebl emails the manager a link.
        channel: state.flags.time_off_sync ? 'hrconnect' : 'email',
        approverId: hire.managerId,
        requestedAt: state.now,
      }
      return { ...state, timeOffRequests: [...state.timeOffRequests, request] }
    }
    case 'decideTimeOff':
      return {
        ...state,
        timeOffRequests: state.timeOffRequests.map((r) =>
          r.id === action.id && r.status === 'pending' ? { ...r, status: action.approve ? 'approved' : 'declined', decidedAt: state.now } : r,
        ),
      }
    case 'simulateSyncFailure':
      return { ...state, sync: { ...state.sync, failNext: action.on } }
    case 'retrySync':
      return { ...state, sync: retrySync(state.sync, action.id, state.now) }
    case 'cancel':
      return hire && hire.status !== 'active' ? moveTo(state, hire, 'cancelled') : state
  }
}

interface Store {
  state: DemoState
  dispatch: React.Dispatch<Action>
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}

export function useFlags(): CustomerFlags {
  return useStore().state.flags
}
