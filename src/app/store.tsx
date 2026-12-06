/**
 * Demo state. Lives in memory and resets on reload (CLAUDE.md §10).
 */
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { customer, featureOn, MVP_RELEASE, type CountryCode, type CustomerFlags, type FlagKey, type Release, type TemplateId } from '../config/flags'
import { DEMO_START } from '../data/company'
import { companyTasks, EMPLOYEE_TASKS, pinTemplate, tasksLeft } from '../features/employee/tasks'
import { estimateCost, type QuoteSnapshot } from '../features/quote/estimateCost'
import { initialSync, recordSync, retrySync, type SyncState } from '../features/sync/events'
import { countWorkingDays, validateRequest, type TimeOffRequest } from '../features/timeoff/requests'
import { clockAfter, hasReached, laterOf, nextApprover, nextStatus, type Hire, type HireStatus } from '../features/tracker/status'

export interface DemoState {
  now: string
  flags: CustomerFlags
  /** Which release the prototype shows (presenter setting). Separate from the customer's flags. */
  release: Release
  /** The company onboarding template for new hires (customer setting). */
  onboardingTemplate: TemplateId
  /** First-hire activation done (terms accepted once per company). */
  activated: boolean
  hire: Hire | null
  /** The estimate as shared with Finance: a snapshot of the numbers at that moment. */
  sharedEstimate: QuoteSnapshot | null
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
  release: MVP_RELEASE,
  onboardingTemplate: customer.onboardingTemplate,
  activated: false,
  hire: null,
  sharedEstimate: null,
  conversionsRequested: [],
  timeOffRequests: [],
  sync: initialSync,
}

export type Action =
  | { type: 'reset' }
  | { type: 'load'; state: DemoState }
  | { type: 'setFlag'; key: FlagKey; value: boolean }
  | { type: 'setRelease'; release: Release }
  | { type: 'setOnboardingTemplate'; template: TemplateId }
  | { type: 'saveDraft'; hire: Omit<Hire, 'status' | 'depositPaid' | 'approvedBy' | 'history' | 'tasksDone' | 'companyTemplate' | 'companyTasksDone'> }
  | { type: 'shareEstimate'; personId: string; country: CountryCode; salary: number; includePopularBenefit: boolean }
  | { type: 'activate'; payDepositNow: boolean }
  | { type: 'approve'; personId: string }
  | { type: 'advance' }
  | { type: 'approveContract' }
  | { type: 'payDeposit' }
  | { type: 'signContract' }
  | { type: 'cancel' }
  | { type: 'completeEmployeeTask'; id: string }
  /** A company onboarding task: by the employee in her view, or marked done by HR for a manager or IT task. */
  | { type: 'completeCompanyTask'; id: string }
  | { type: 'requestConversion'; contractorId: string }
  | { type: 'requestTimeOff'; from: string; to: string }
  | { type: 'decideTimeOff'; id: string; approve: boolean }
  | { type: 'confirmTimeOff'; id: string }
  | { type: 'simulateSyncFailure'; on: boolean }
  | { type: 'retrySync'; id: string }

/** Leave the manager approved that Pebl hasn't confirmed in payroll yet. */
export function awaitingPayroll(state: DemoState): TimeOffRequest[] {
  return state.timeOffRequests.filter((r) => r.status === 'approved' && !r.payrollConfirmedAt)
}

/** Can the hire leave draft? First-hire activation must be done before anything goes to Pebl. */
export function submissionBlocked(state: DemoState): 'activation' | null {
  return state.hire?.status === 'draft' && !state.activated ? 'activation' : null
}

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
    case 'setRelease':
      return { ...state, release: action.release }
    case 'setOnboardingTemplate': {
      // New hires get the new template. The current hire takes it too, until she has finished a company task.
      const repin = hire && hire.status !== 'cancelled' && hire.companyTasksDone.length === 0
      return {
        ...state,
        onboardingTemplate: action.template,
        hire: repin ? { ...hire, companyTemplate: pinTemplate(action.template) } : hire,
      }
    }
    case 'shareEstimate': {
      const e = estimateCost(action.country, action.salary, { includePopularBenefit: action.includePopularBenefit })
      const snapshot: QuoteSnapshot = {
        id: `quote-${action.country}-${action.salary}-${action.includePopularBenefit ? 'b' : 'n'}`,
        sharedWith: action.personId,
        sharedAt: state.now,
        country: action.country,
        salary: action.salary,
        includePopularBenefit: action.includePopularBenefit,
        currency: e.currency,
        monthlyTotal: e.monthlyTotal,
        annualTotal: e.annualTotal,
        usdAnnualTotal: e.usd.annualTotal,
        usdPerUnit: e.usdPerUnit,
      }
      return { ...state, sharedEstimate: snapshot }
    }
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
          companyTemplate: pinTemplate(state.onboardingTemplate),
          companyTasksDone: [],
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
      // Nothing reaches Pebl before first-hire activation, and only the next person in the chain can approve.
      if (!hire || hire.status !== 'draft' || submissionBlocked(state)) return state
      const due = nextApprover(hire)
      if (due && due.personId !== action.personId) return state
      if (!due) return moveTo(state, hire, 'submitted')
      const approved = { ...hire, approvedBy: [...hire.approvedBy, action.personId] }
      // Once the whole chain has approved, the hire goes to Pebl.
      return nextApprover(approved) ? { ...state, hire: approved } : moveTo(state, approved, 'submitted')
    }
    case 'advance': {
      if (!hire) return state
      // Pebl confirms approved leave in payroll before anything else moves.
      const toConfirm = awaitingPayroll(state)[0]
      if (toConfirm) return core(state, { type: 'confirmTimeOff', id: toConfirm.id })
      if (hire.status === 'draft') {
        // Advance follows the same rules as the screens: no activation, no submission.
        if (submissionBlocked(state)) return state
        const approver = nextApprover(hire)
        return core(state, { type: 'approve', personId: approver?.personId ?? 'priya-shah' })
      }
      const next = nextStatus(hire)
      if (!next) return state
      // The demo clock only moves forward.
      const now = laterOf(clockAfter(hire, state.now), state.now)
      // Advancing past signing simulates Maria finishing her Pebl employment tasks. Company tasks are left as they are.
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
    case 'completeCompanyTask': {
      // Operational only: the hire status, employment and payroll never change here.
      if (!hire || !hasReached(hire, 'signed') || hire.companyTasksDone.includes(action.id)) return state
      if (!companyTasks(hire.companyTemplate).some((x) => x.id === action.id)) return state
      return { ...state, hire: { ...hire, companyTasksDone: [...hire.companyTasksDone, action.id] } }
    }
    case 'requestConversion':
      return state.conversionsRequested.includes(action.contractorId)
        ? state
        : { ...state, conversionsRequested: [...state.conversionsRequested, action.contractorId] }
    case 'requestTimeOff': {
      // Same rules as the form: no overlaps, no more than the balance, nothing before the start date.
      if (!hire || validateRequest(hire, state.timeOffRequests, action.from, action.to)) return state
      const request: TimeOffRequest = {
        id: `to-${state.timeOffRequests.length + 1}`,
        personId: hire.id,
        from: action.from,
        to: action.to,
        days: countWorkingDays(action.from, action.to),
        type: 'Annual leave',
        status: 'pending',
        // With Time off sync on, the manager approves in HRConnect; otherwise Pebl emails the manager a link.
        channel: featureOn(state, 'time_off_sync') ? 'hrconnect' : 'email',
        approverId: hire.managerId,
        requestedAt: state.now,
      }
      return { ...state, timeOffRequests: [...state.timeOffRequests, request] }
    }
    case 'decideTimeOff':
      // Decided once only: approving or declining again changes nothing.
      if (!state.timeOffRequests.some((r) => r.id === action.id && r.status === 'pending')) return state
      return {
        ...state,
        timeOffRequests: state.timeOffRequests.map((r) =>
          r.id === action.id && r.status === 'pending' ? { ...r, status: action.approve ? 'approved' : 'declined', decidedAt: state.now } : r,
        ),
      }
    case 'confirmTimeOff':
      // Pebl's payroll confirmation, after the manager approved. Once only.
      return awaitingPayroll(state).some((r) => r.id === action.id)
        ? {
            ...state,
            timeOffRequests: state.timeOffRequests.map((r) => (r.id === action.id ? { ...r, payrollConfirmedAt: state.now } : r)),
          }
        : state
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

/** Features as they work right now: the customer's flag, limited to the release being shown. */
export function effectiveFlags(state: DemoState): CustomerFlags {
  const keys = Object.keys(state.flags) as FlagKey[]
  return Object.fromEntries(keys.map((k) => [k, featureOn(state, k)])) as unknown as CustomerFlags
}

export function useFlags(): CustomerFlags {
  return effectiveFlags(useStore().state)
}
