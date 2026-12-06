/**
 * The customer's configuration as one readable model: its profile plus any approved change.
 * Used by Settings → Configuration and Implementation context, so both always agree.
 */
import { configExtras, configVersion, type DemoState } from '../../app/store'
import { countryConfig, ONBOARDING_TEMPLATES, type TemplateTask } from '../../config/flags'
import { CUSTOMERS, type AcceptanceTest, type ConfigVersion, type Decision, type Requirement } from '../../data/customers'
import type { ApprovalStep } from '../../data/customers'

/** What every customer shares and none can change. Keys: shared.<id>. */
export const SHARED_CAPABILITIES = ['countryRules', 'contracts', 'readiness', 'payroll'] as const

export interface CustomerConfiguration {
  version: string
  /** The version this change made, when one is approved. */
  changedIn?: string
  steps: ApprovalStep[]
  tasks: (TemplateTask & { added?: boolean })[]
  leaveDays: number
  leaveFloor: number
}

export function configurationOf(state: DemoState): CustomerConfiguration {
  const profile = CUSTOMERS[state.customerId]
  const extras = configExtras(state)
  const leave = countryConfig.PT.fields.find((f) => f.id === 'annualLeaveDays')
  return {
    version: configVersion(state),
    changedIn: state.appliedChanges.length ? configVersion(state) : undefined,
    steps: extras.steps,
    tasks: [...ONBOARDING_TEMPLATES[state.onboardingTemplate].tasks, ...extras.tasks.map((x) => ({ ...x, added: true }))].sort((a, b) => a.dueDay - b.dueDay),
    leaveDays: profile.policyDefaults.annualLeaveDays,
    leaveFloor: leave?.kind === 'number' ? leave.min?.value ?? 0 : 0,
  }
}

/** The implementation documents, with what an approved change added. */
export function documentsOf(state: DemoState): {
  requirements: Requirement[]
  decisions: Decision[]
  tests: AcceptanceTest[]
  history: ConfigVersion[]
} {
  const profile = CUSTOMERS[state.customerId]
  const { docs, change } = profile
  const applied = state.appliedChanges.find((c) => c.id === change.id)
  if (!applied) return docs
  const date = applied.at.slice(0, 10)
  const testIds = change.tests.map((x) => x.split(':')[0])
  return {
    requirements: [...docs.requirements, change.adds.requirement],
    decisions: [...docs.decisions, { ...change.adds.decision, date }],
    tests: [...docs.tests, ...change.tests.map((x) => ({ id: x.split(':')[0], text: x.slice(x.indexOf(':') + 1).trim(), pass: true }))],
    history: [
      ...docs.history,
      { version: configVersion(state), date, changes: [change.summary], approvedBy: change.adds.decision.approvedBy, tests: testIds },
    ],
  }
}
