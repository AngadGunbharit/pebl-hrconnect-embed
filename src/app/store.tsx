/**
 * Demo state. Lives in memory and resets on reload (CLAUDE.md §10).
 */
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { customer, type CustomerFlags, type FlagKey } from '../config/flags'
import { DEMO_START } from '../data/company'
import { clockAfter, nextApprover, nextStatus, type Hire, type HireStatus } from '../features/tracker/status'

export interface DemoState {
  now: string
  flags: CustomerFlags
  /** First-hire activation done (terms accepted once per company). */
  activated: boolean
  hire: Hire | null
  estimateSharedWith: string | null
  /** Onboarding checklist items the employee has completed (Maria's view). */
  checklistDone: string[]
  /** Contractors Priya asked Pebl to convert (contractor conversion). */
  conversionsRequested: string[]
}

export const initialState: DemoState = {
  now: DEMO_START,
  flags: { ...customer.flags },
  activated: false,
  hire: null,
  estimateSharedWith: null,
  checklistDone: [],
  conversionsRequested: [],
}

export type Action =
  | { type: 'reset' }
  | { type: 'load'; state: DemoState }
  | { type: 'setFlag'; key: FlagKey; value: boolean }
  | { type: 'saveDraft'; hire: Omit<Hire, 'status' | 'depositPaid' | 'approvedBy' | 'history'> }
  | { type: 'shareEstimate'; personId: string }
  | { type: 'activate'; payDepositNow: boolean }
  | { type: 'approve'; personId: string }
  | { type: 'advance' }
  | { type: 'approveContract' }
  | { type: 'payDeposit' }
  | { type: 'signContract' }
  | { type: 'cancel' }
  | { type: 'completeChecklistItem'; id: string }
  | { type: 'requestConversion'; contractorId: string }

function moveTo(state: DemoState, hire: Hire, status: HireStatus, at = state.now): DemoState {
  return { ...state, hire: { ...hire, status, history: [...hire.history, { status, at }] } }
}

export function reducer(state: DemoState, action: Action): DemoState {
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
        return approver ? reducer(state, { type: 'approve', personId: approver.personId }) : state
      }
      const next = nextStatus(hire)
      if (!next) return state
      const now = clockAfter(hire, state.now)
      return moveTo({ ...state, now }, hire, next, now)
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
    case 'completeChecklistItem':
      return state.checklistDone.includes(action.id) ? state : { ...state, checklistDone: [...state.checklistDone, action.id] }
    case 'requestConversion':
      return state.conversionsRequested.includes(action.contractorId)
        ? state
        : { ...state, conversionsRequested: [...state.conversionsRequested, action.contractorId] }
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
