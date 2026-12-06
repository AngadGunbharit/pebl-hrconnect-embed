/**
 * Customer profiles: tenants inside HRConnect. Same employment core, different workflow.
 *
 * A profile is the customer layer only: company details, approval chain, onboarding template,
 * leave policy, learning integration, and its implementation documents. Country rules, contract
 * templates, legal readiness and payroll come from the country layer (config/flags.ts) and are
 * the same for every customer.
 *
 * One profile is active at a time. Switching resets the demo for that customer.
 */
import type { ApprovalRule, CountryCode, CustomerFlags, TemplateId, TemplateTask } from '../../config/flags'
import { registerGlobalVar } from '../../i18n'
import type { MessageKey } from '../../i18n/en'
import { harbor } from './harbor'
import { northwind } from './northwind'
import { tessel } from './tessel'

export type CustomerId = 'northwind' | 'harbor' | 'tessel'

/** A configuration change: what the simulated assistant proposes when a request matches. */
export interface ChangeProposal {
  id: string
  /** The preset request shown in the box. */
  prompt: string
  /** Words that must all appear in a request for it to match this proposal. */
  match: string[]
  reuse: string
  before: string[]
  after: string[]
  impact: { screens: string[]; integrations: string[]; otherCustomers: string }
  tests: string[]
  docs: string[]
  /** What approving it changes in the configuration. */
  effect: { kind: 'approval_step'; step: ApprovalStep } | { kind: 'task'; task: TemplateTask }
  /** The documentation approving it adds. */
  adds: { requirement: Requirement; decision: Omit<Decision, 'date'> }
  summary: string
}

/** An extra approver for some hires, added on top of the matching rule. */
export interface ApprovalStep {
  department: string
  basis: ApprovalRule['basis']
  minUsd: number
  personId: string
  roleKey: MessageKey
  /** Where the step goes in the chain: before everyone else. */
  position: 'first'
}

export interface Requirement {
  id: string
  text: string
}
export interface Decision {
  date: string
  what: string
  why: string
  approvedBy: string
}
export interface AcceptanceTest {
  id: string
  text: string
  pass: boolean
}
export interface ConfigVersion {
  version: string
  date: string
  changes: string[]
  approvedBy: string
  tests: string[]
}

export interface CustomerProfile {
  id: CustomerId
  name: string
  legalName: string
  /** Dictionary key: industry.<id>. */
  industry: MessageKey
  headcount: number
  emailDomain: string
  address: string
  taxId: string
  entities: CountryCode[]
  /** Where today's employees work, by entity. Illustrative. Sums to headcount and annualPeopleCostUsd. */
  entityWorkforce: { code: CountryCode; entity: string; people: number; annualCostUsd: number }[]
  annualPeopleCostUsd: number
  departments: string[]
  flags: CustomerFlags
  approvalRules: ApprovalRule[]
  onboardingTemplate: TemplateId
  /** Due day for each template task, counted from the start date (day 1). */
  policyDefaults: { annualLeaveDays: number; probationDays: number }
  /** The customer's learning system. A future concept: shown, never connected. */
  learning: MessageKey
  /**
   * Implementation context: the customer's own working documents. Kept in English,
   * the working language of the implementation team, like people's names and titles.
   */
  docs: {
    requirements: Requirement[]
    mappings: { hrconnect: string; pebl: string; owner: string }[]
    decisions: Decision[]
    tests: AcceptanceTest[]
    history: ConfigVersion[]
  }
  change: ChangeProposal
}

export const CUSTOMERS: Record<CustomerId, CustomerProfile> = { northwind, harbor, tessel }
export const CUSTOMER_IDS = Object.keys(CUSTOMERS) as CustomerId[]
export const DEFAULT_CUSTOMER: CustomerId = 'northwind'

export const isCustomerId = (v: unknown): v is CustomerId => typeof v === 'string' && v in CUSTOMERS

/** ?customer=tessel on any deep link starts the demo as that customer. */
function fromUrl(): CustomerId {
  try {
    const v = new URLSearchParams(window.location.search).get('customer')
    return isCustomerId(v) ? v : DEFAULT_CUSTOMER
  } catch {
    return DEFAULT_CUSTOMER
  }
}

let active: CustomerId = fromUrl()

export const activeCustomerId = () => active
export const activeProfile = (): CustomerProfile => CUSTOMERS[active]

/** Called by the store when the demo resets or loads a state for a customer. */
export function setActiveCustomer(id: CustomerId) {
  active = id
}

// Every sentence with {company} reads the active customer's name.
registerGlobalVar('company', () => activeProfile().name)
