/**
 * Demo state. Lives in memory and resets on reload (CLAUDE.md §10).
 */
import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { restartLiveClock } from './liveClock'
import { featureOn, MVP_RELEASE, type CountryCode, type CustomerFlags, type FlagKey, type Release, type TemplateId, type TemplateTask } from '../config/flags'
import { DEMO_START } from '../data/company'
import { activeCustomerId, CUSTOMERS, DEFAULT_CUSTOMER, setActiveCustomer, type ApprovalStep, type CustomerId } from '../data/customers'
import { companyTasks, EMPLOYEE_TASKS, pinTemplate, tasksLeft } from '../features/employee/tasks'
import { estimateCost, type QuoteSnapshot } from '../features/quote/estimateCost'
import { initialSync, recordSync, retrySync, type SyncState } from '../features/sync/events'
import { SIGNED_IN_ID, TEAM_REQUESTS, type TeamRequest } from '../features/timeoff/team'
import { countWorkingDays, validateRequest, type TimeOffRequest } from '../features/timeoff/requests'
import { approvalChain, clockAfter, hasReached, laterOf, nextApprover, nextStatus, type Hire, type HireStatus } from '../features/tracker/status'

export interface DemoState {
  /** Which customer (tenant) the demo runs as. Only the customer layer changes with it. */
  customerId: CustomerId
  /** Configuration changes approved in this session (simulated change requests), with when. */
  appliedChanges: { id: string; at: string }[]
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
  /** Entity employees' requests, approved natively in HRConnect (no Pebl step). */
  teamRequests: TeamRequest[]
  /** Events delivered from Pebl to HRConnect (integration health). */
  sync: SyncState
}

/** The starting state for a customer: Monday 9:04 am, no hire, the complete MVP (M3), its own defaults. */
export function initialFor(id: CustomerId): DemoState {
  const profile = CUSTOMERS[id]
  return {
    customerId: id,
    appliedChanges: [],
    now: DEMO_START,
    flags: { ...profile.flags },
    release: MVP_RELEASE,
    onboardingTemplate: profile.onboardingTemplate,
    activated: false,
    hire: null,
    sharedEstimate: null,
    conversionsRequested: [],
    timeOffRequests: [],
    teamRequests: TEAM_REQUESTS.map((r) => ({ ...r })),
    sync: initialSync,
  }
}

export const initialState: DemoState = initialFor(activeCustomerId())

/** What approved configuration changes add on top of the customer's profile. */
export function configExtras(state: Pick<DemoState, 'customerId' | 'appliedChanges'>): { steps: ApprovalStep[]; tasks: TemplateTask[] } {
  const change = CUSTOMERS[state.customerId].change
  const applied = state.appliedChanges.some((c) => c.id === change.id)
  return {
    steps: applied && change.effect.kind === 'approval_step' ? [change.effect.step] : [],
    tasks: applied && change.effect.kind === 'task' ? [change.effect.task] : [],
  }
}

/** The customer's configuration version: v1.0 at go-live, one minor version per approved change. */
export function configVersion(state: Pick<DemoState, 'appliedChanges'>): string {
  return `v1.${state.appliedChanges.length}`
}

export type Action =
  /** Back to Monday 9:04 am. Switching customers is a reset for that customer. */
  | { type: 'reset'; customer?: CustomerId }
  | { type: 'load'; state: DemoState }
  /** Approve a simulated configuration change: the next version goes live for new hires. */
  | { type: 'approveChange'; id: string }
  | { type: 'setFlag'; key: FlagKey; value: boolean }
  | { type: 'setRelease'; release: Release }
  | { type: 'setOnboardingTemplate'; template: TemplateId }
  | { type: 'saveDraft'; hire: Omit<Hire, 'status' | 'depositPaid' | 'approvers' | 'approvedBy' | 'history' | 'tasksDone' | 'companyTemplate' | 'companyTasksDone'> }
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
  /** The signed-in user decides a request from her own team. Only the approver can. */
  | { type: 'decideTeamTimeOff'; id: string; approve: boolean }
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
    case 'reset': {
      // The text and rules on screen read the active customer, so it switches with the state.
      const id = action.customer ?? DEFAULT_CUSTOMER
      setActiveCustomer(id)
      return initialFor(id)
    }
    case 'load':
      setActiveCustomer(action.state.customerId)
      return action.state
    case 'approveChange': {
      const change = CUSTOMERS[state.customerId].change
      if (change.id !== action.id || state.appliedChanges.some((c) => c.id === action.id)) return state
      const next = { ...state, appliedChanges: [...state.appliedChanges, { id: action.id, at: state.now }] }
      // A hire in progress picks up an added task only while she hasn't finished a company task (same rule as a template switch).
      const repin = hire && hire.status !== 'cancelled' && hire.companyTasksDone.length === 0
      return repin ? { ...next, hire: { ...hire, companyTemplate: pinTemplate(state.onboardingTemplate, configExtras(next).tasks, hire.department) } } : next
    }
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
        hire: repin ? { ...hire, companyTemplate: pinTemplate(action.template, configExtras(state).tasks, hire.department) } : hire,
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
          // The customer's approval chain and onboarding template, as configured right now.
          approvers: approvalChain(action.hire, configExtras(state).steps).approvers,
          approvedBy: [],
          tasksDone: [],
          companyTemplate: pinTemplate(state.onboardingTemplate, configExtras(state).tasks, action.hire.department),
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
        if (!approver) return moveTo(state, hire, 'submitted')
        return core(state, { type: 'approve', personId: approver.personId })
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
    case 'decideTeamTimeOff':
      if (!state.teamRequests.some((r) => r.id === action.id && r.status === 'pending' && r.approverId === SIGNED_IN_ID)) return state
      return {
        ...state,
        teamRequests: state.teamRequests.map((r) => (r.id === action.id ? { ...r, status: action.approve ? 'approved' : 'declined', decidedAt: state.now } : r)),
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
  const [state, rawDispatch] = useReducer(reducer, initialState)
  // Screens read the active customer through config getters; keep it in step with the state being rendered.
  setActiveCustomer(state.customerId)
  // Reset and jumps set the clock outright; the ticking display starts again from the store's time.
  const dispatch = useCallback((action: Action) => {
    if (action.type === 'reset' || action.type === 'load') restartLiveClock()
    rawDispatch(action)
  }, [])
  const value = useMemo(() => ({ state, dispatch }), [state, dispatch])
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
