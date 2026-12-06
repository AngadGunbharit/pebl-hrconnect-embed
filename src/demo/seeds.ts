/**
 * "Jump to step" builds each starting point by replaying real actions through the
 * same reducer the UI uses, so seeded state can never drift from the real flow.
 */
import { initialFor, reducer, type Action, type DemoState } from '../app/store'
import { countryConfig } from '../config/flags'
import { activeCustomerId } from '../data/customers'
import { candidate } from '../data/people'
import { initialTermValue } from '../features/hire-flow/validate'
import { HIRE_PERSON_ID } from '../features/people/workforce'
import type { HireStatus } from '../features/tracker/status'
import { t } from '../i18n'
import type { MessageKey } from '../i18n/en'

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

/** Priya shares the Portugal estimate with Dana: a snapshot of the numbers at that moment. */
const shareAction = (): Action => ({
  type: 'shareEstimate',
  personId: 'dana-lee',
  country: candidate.country,
  salary: candidate.salary,
  includePopularBenefit: false,
})

/** Replays real actions from Monday 9:04 am, as the customer the demo is running as. */
function replay(actions: Action[]): DemoState {
  return actions.reduce(reducer, initialFor(activeCustomerId()))
}

/** Every approver in the customer's chain approves, in order (two for Northwind, one for Harbor & Pine, three for Tessel). */
function approveAll(state: DemoState): DemoState {
  for (let i = 0; i < 5 && state.hire?.status === 'draft'; i++) state = reducer(state, { type: 'advance' })
  return state
}

/** Draft → approved by the chain → advanced until it reaches `status`. Deposit paid along the way. */
function hireAt(status: HireStatus, extra: Action[] = []): DemoState {
  let state = approveAll(replay([shareAction(), draftAction(), { type: 'activate', payDepositNow: false }]))
  for (let i = 0; i < 12 && state.hire && state.hire.status !== status; i++) {
    const action: Action = state.hire.status === 'approved_by_customer' ? { type: 'payDeposit' } : { type: 'advance' }
    state = reducer(state, action)
  }
  return extra.reduce(reducer, state)
}

/** Step names come from the dictionary (step.<n>), read when shown, so they follow the language picker. */
const withLabel = (s: Omit<DemoStep, 'label'>): DemoStep =>
  Object.defineProperty(s, 'label', { get: () => t(`step.${s.n}` as MessageKey), enumerable: true }) as DemoStep

export const DEMO_STEPS: DemoStep[] = ([
  { n: 1, path: '/', build: () => replay([]) },
  { n: 2, path: '/people/new?country=PT', build: () => replay([]) },
  { n: 3, path: '/quote/PT', build: () => replay([]) },
  { n: 4, path: '/hire/PT', build: () => replay([shareAction()]) },
  {
    n: 5,
    path: '/hire/activate',
    build: () => replay([shareAction(), draftAction()]),
  },
  {
    n: 6,
    path: '/hire/approval',
    build: () => replay([shareAction(), draftAction(), { type: 'activate', payDepositNow: false }]),
  },
  { n: 7, path: '/hiring?hire=current', build: () => hireAt('in_review') },
  { n: 8, path: '/employee', build: () => hireAt('sent_to_employee') },
  { n: 9, path: '/people', build: () => hireAt('active') },
  { n: 10, path: '/settings', build: () => hireAt('active') },

  // ── Optional branches ──
  {
    n: 11,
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
    path: '/hiring?hire=current',
    branch: true,
    // The contract becomes ready at Pebl, but the update fails to reach HRConnect.
    build: () => hireAt('in_review', [{ type: 'simulateSyncFailure', on: true }, { type: 'advance' }]),
  },
  {
    n: 13,
    path: '/quote/PT?rtw=sponsor',
    branch: true,
    build: () => replay([]),
  },
] as Omit<DemoStep, 'label'>[]).map(withLabel)
