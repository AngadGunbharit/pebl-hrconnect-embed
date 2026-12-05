/**
 * "Jump to step" builds each starting point by replaying real actions through the
 * same reducer the UI uses, so seeded state can never drift from the real flow.
 */
import { initialState, reducer, type Action, type DemoState } from '../app/store'
import { countryConfig } from '../config/flags'
import { candidate } from '../data/people'
import { initialTermValue } from '../features/hire-flow/validate'
import { HIRE_PERSON_ID } from '../features/people/workforce'
import type { HireStatus } from '../features/tracker/status'

export interface DemoStep {
  n: number
  label: string
  path: string
  /** Not built yet (P1/P2). Shown disabled. */
  pending?: boolean
  /** Optional branch off the main 7-minute path, opened only if the panel asks. */
  branch?: boolean
  build: () => DemoState
}

const draftAction = (): Action => {
  const terms: Record<string, string | number> = {}
  for (const f of countryConfig.PT.fields) terms[f.id] = initialTermValue(f)
  const { country, ...rest } = candidate
  return {
    type: 'saveDraft',
    hire: { id: HIRE_PERSON_ID, country, ...rest, includePopularBenefit: true, terms },
  }
}

function replay(actions: Action[]): DemoState {
  return actions.reduce(reducer, { ...initialState, flags: { ...initialState.flags } })
}

/** Draft → approved by the chain → advanced until it reaches `status`. Deposit paid along the way. */
function hireAt(status: HireStatus, extra: Action[] = []): DemoState {
  let state = replay([
    { type: 'shareEstimate', personId: 'dana-lee' },
    draftAction(),
    { type: 'activate', payDepositNow: false },
    { type: 'approve', personId: 'dana-lee' },
    { type: 'approve', personId: 'priya-shah' },
  ])
  for (let i = 0; i < 12 && state.hire && state.hire.status !== status; i++) {
    const action: Action = state.hire.status === 'approved_by_customer' ? { type: 'payDeposit' } : { type: 'advance' }
    state = reducer(state, action)
  }
  return extra.reduce(reducer, state)
}

export const DEMO_STEPS: DemoStep[] = [
  { n: 1, label: "CEO's message", path: '/', build: () => replay([]) },
  { n: 2, label: 'Add employee: Portugal', path: '/people/new?country=PT', build: () => replay([]) },
  { n: 3, label: 'Instant answer', path: '/quote/PT', build: () => replay([]) },
  { n: 4, label: 'Hire flow', path: '/hire/PT', build: () => replay([{ type: 'shareEstimate', personId: 'dana-lee' }]) },
  {
    n: 5,
    label: 'First-hire activation',
    path: '/hire/activate',
    build: () => replay([{ type: 'shareEstimate', personId: 'dana-lee' }, draftAction()]),
  },
  {
    n: 6,
    label: 'Approval routing',
    path: '/hire/approval',
    build: () => replay([{ type: 'shareEstimate', personId: 'dana-lee' }, draftAction(), { type: 'activate', payDepositNow: false }]),
  },
  { n: 7, label: 'Tracker', path: '/hiring?hire=current', build: () => hireAt('in_review') },
  { n: 8, label: "Maria's view", path: '/employee', build: () => hireAt('sent_to_employee') },
  { n: 9, label: 'Directory with Maria', path: '/people', build: () => hireAt('active') },
  { n: 10, label: 'Settings: Time off sync', path: '/settings', build: () => hireAt('active') },

  // ── Optional branches ──
  {
    n: 11,
    label: 'Time-off request awaiting Sam',
    path: '/time-off',
    branch: true,
    build: () =>
      hireAt('active', [
        { type: 'setFlag', key: 'time_off_sync', value: true },
        { type: 'requestTimeOff', from: '2027-04-19', to: '2027-04-23' },
      ]),
  },
  {
    n: 12,
    label: 'Sync delayed in the tracker',
    path: '/hiring?hire=current',
    branch: true,
    // The contract becomes ready at Pebl, but the update fails to reach HRConnect.
    build: () => hireAt('in_review', [{ type: 'simulateSyncFailure', on: true }, { type: 'advance' }]),
  },
  {
    n: 13,
    label: 'Visa sponsorship changes the answer',
    path: '/quote/PT?rtw=sponsor',
    branch: true,
    build: () => replay([]),
  },
]
