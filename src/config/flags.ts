/**
 * Configuration model: three layers, one file.
 *
 *   1. Partner  (HRConnect)      set once by Pebl + HRConnect
 *   2. Customer (Northwind Labs) set by Priya, self-serve
 *   3. Country  (Pebl-owned)     never set by the customer
 *
 * The rule: customers configure preferences ABOVE the legal floor, never below it.
 * Flags decide what is offered, never what is legal.
 *
 * All legal values are illustrative for this demo, not legal advice.
 *
 * Text a person reads (labels, legal reasons) is a dictionary key, so it follows the language picker.
 */

import { activeProfile } from '../data/customers'
import { countryName, t } from '../i18n'
import type { MessageKey } from '../i18n/en'

export type CountryCode = 'US' | 'GB' | 'PT' | 'DE' | 'BR' | 'IN' | 'CA' | 'NG'

// ─────────────────────────────────────────────────────────────
// Layer 1 · Partner (HRConnect). Set once, applies to 4,000+ customers.
// ─────────────────────────────────────────────────────────────

export type ModuleId = 'eor_hiring' | 'time_off_sync' | 'market_insights' | 'contractor_conversion' | 'ask_alfie'

export type EntryPoint = 'people.add_employee' | 'hiring.new_hire' | 'reports.headcount'

export interface PartnerConfig {
  id: string
  name: string
  theme: {
    /** Deep teal scale. The embedded Pebl component inherits these tokens. */
    brand: Record<50 | 100 | 200 | 500 | 600 | 700 | 800 | 900, string>
    radius: string
    fontStack: string
  }
  /** Plain text co-brand mark. No Pebl logo assets. */
  poweredBy: string
  enabledModules: ModuleId[]
  entryPoints: EntryPoint[]
  supportRouting: {
    hrisQuestions: string
    employmentQuestions: string
  }
}

export const partner: PartnerConfig = {
  id: 'hrconnect',
  name: 'HRConnect',
  theme: {
    brand: {
      50: '#effaf9',
      100: '#d1f0ec',
      200: '#a3e0d9',
      500: '#148a83',
      600: '#0e7470',
      700: '#0b5f5c',
      800: '#0a4d4b',
      900: '#083b3a',
    },
    radius: '14px',
    // Fustat (SIL OFL 1.1), self-hosted in src/assets/fonts. System fonts are the fallback.
    fontStack:
      'Fustat, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  poweredBy: 'Powered by Pebl',
  enabledModules: ['eor_hiring', 'time_off_sync', 'market_insights', 'contractor_conversion', 'ask_alfie'],
  entryPoints: ['people.add_employee', 'hiring.new_hire', 'reports.headcount'],
  supportRouting: {
    hrisQuestions: 'HRConnect support',
    employmentQuestions: 'Pebl HR specialist (named, per employee)',
  },
}

// ─────────────────────────────────────────────────────────────
// Layer 2 · Customer (the active tenant, from src/data/customers). Set self-serve by the customer's admin.
// ─────────────────────────────────────────────────────────────

export interface CustomerFlags {
  /** Offer "Hire through Pebl" where the company has no entity. */
  eor_hiring: boolean
  /** Show and manage EOR employees' time off inside HRConnect. */
  time_off_sync: boolean
  /** Spot contractors at misclassification risk and offer conversion. */
  contractor_conversion: boolean
  /** Hire by intent: describe the hire in a sentence. */
  ask_alfie: boolean
  /**
   * Market intelligence: pay benchmarks, benefit adoption, what similar companies do.
   * A future concept (M4), off in the MVP. Essential employment alerts (deposit,
   * contract approval, start-date risk, country rules) are not a flag: they always show.
   */
  market_insights: boolean
}

export type FlagKey = keyof CustomerFlags

export interface ApprovalRule {
  id: string
  description: string
  /** What the rule compares: the annual cost of employment, or the base salary. Both in USD. */
  basis: 'annual_cost' | 'base_salary'
  /** Applies when the amount is above this. */
  thresholdUsd: number
  /** …and at or below this, when set. */
  maxUsd?: number
  appliesTo: 'international_hires'
  approvers: { personId: string; role: string }[]
}

export interface CustomerConfig {
  id: string
  name: string
  flags: CustomerFlags
  approvalRules: ApprovalRule[]
  whoCanHire: string[]
  /** The company onboarding checklist new hires get, on top of Pebl's employment tasks. */
  onboardingTemplate: TemplateId
  /** Company policy defaults. Must sit at or above each country's legal floor. */
  policyDefaults: {
    annualLeaveDays: number
    probationDays: number
  }
}

/**
 * The active customer. Each profile lives in src/data/customers (Northwind Labs, Harbor & Pine
 * Outfitters, Tessel Bank); switching customers changes only this layer.
 */
export const customer: CustomerConfig = {
  get id() {
    return activeProfile().id
  },
  get name() {
    return activeProfile().name
  },
  get flags() {
    return activeProfile().flags
  },
  get onboardingTemplate() {
    return activeProfile().onboardingTemplate
  },
  get approvalRules() {
    return activeProfile().approvalRules
  },
  get whoCanHire() {
    return [t('role.headOfPeople'), t('role.peopleOps')]
  },
  get policyDefaults() {
    return activeProfile().policyDefaults
  },
}

// ── Releases: what the prototype shows, separate from what the customer turned on ──
//
// M3 is the complete MVP. M4 to M6 are future concepts, built to show direction.
// A feature works only when its release is shown AND the customer's flag is on.

export type Release = 'M3' | 'M4' | 'M5' | 'M6'
export const RELEASES: Release[] = ['M3', 'M4', 'M5', 'M6']
export const MVP_RELEASE: Release = 'M3'

export function releaseIncludes(shown: Release, needed: Release): boolean {
  return RELEASES.indexOf(shown) >= RELEASES.indexOf(needed)
}

/** Labels for Settings and the demo drawer. `available` = built in this prototype. */
/** Flag names and descriptions come from the dictionary (flag.<key>.label), in the current language. */
const flagMeta = (key: FlagKey, available: boolean, release: Release) => ({
  available,
  release,
  /** Not part of the MVP: labelled "Future concept" wherever it shows. */
  concept: release !== MVP_RELEASE,
  get label() {
    return t(`flag.${key}.label` as MessageKey)
  },
  get description() {
    return t(`flag.${key}.description` as MessageKey)
  },
})

export const FLAG_META: Record<FlagKey, { label: string; description: string; available: boolean; release: Release; concept: boolean }> = {
  eor_hiring: flagMeta('eor_hiring', true, 'M3'),
  time_off_sync: flagMeta('time_off_sync', true, 'M3'),
  market_insights: flagMeta('market_insights', true, 'M4'),
  contractor_conversion: flagMeta('contractor_conversion', true, 'M5'),
  ask_alfie: flagMeta('ask_alfie', false, 'M6'),
}

/** Is this feature live? Its release must be shown and the customer must have it on. */
export function featureOn(state: { flags: CustomerFlags; release: Release }, key: FlagKey): boolean {
  return state.flags[key] && releaseIncludes(state.release, FLAG_META[key].release)
}

// ── Company onboarding templates (customer-owned, versioned) ──
//
// Run alongside Pebl's employment tasks, never instead of them. They can't remove,
// edit or reorder a statutory task, and finishing them never changes employment or payroll status.

export type TemplateId = 'standard' | 'engineering' | 'retail' | 'finance'
export type CompanyTaskOwner = 'employee' | 'manager' | 'it'

export interface TemplateTask {
  id: string
  owner: CompanyTaskOwner
  /** Due on this day, counted from the start date (day 1). */
  dueDay: number
  /** Only for hires in this department. */
  department?: string
}

export interface OnboardingTemplate {
  id: TemplateId
  version: number
  tasks: TemplateTask[]
}

export const ONBOARDING_TEMPLATES: Record<TemplateId, OnboardingTemplate> = {
  // HRConnect's starter template, for customers who haven't made their own.
  standard: {
    id: 'standard',
    version: 3,
    tasks: [
      { id: 'orientation', owner: 'employee', dueDay: 1 },
      { id: 'security', owner: 'employee', dueDay: 2 },
      { id: 'manager_intro', owner: 'manager', dueDay: 1 },
      { id: 'systems', owner: 'it', dueDay: 1 },
    ],
  },
  // Northwind Labs
  engineering: {
    id: 'engineering',
    version: 2,
    tasks: [
      { id: 'eng_orientation', owner: 'employee', dueDay: 1 },
      { id: 'security', owner: 'employee', dueDay: 2 },
      { id: 'code_access', owner: 'it', dueDay: 3 },
      { id: 'manager_intro', owner: 'manager', dueDay: 1 },
    ],
  },
  // Harbor & Pine Outfitters
  retail: {
    id: 'retail',
    version: 1,
    tasks: [
      { id: 'store_safety', owner: 'employee', dueDay: 2 },
      { id: 'pos_training', owner: 'employee', dueDay: 3 },
      { id: 'shift_setup', owner: 'manager', dueDay: 1 },
      { id: 'manager_walkthrough', owner: 'manager', dueDay: 1 },
    ],
  },
  // Tessel Bank
  finance: {
    id: 'finance',
    version: 1,
    tasks: [
      { id: 'finance_controls', owner: 'employee', dueDay: 5 },
      { id: 'background_ack', owner: 'employee', dueDay: 1 },
      { id: 'dual_systems', owner: 'it', dueDay: 2 },
      { id: 'manager_intro', owner: 'manager', dueDay: 1 },
    ],
  },
}

// ─────────────────────────────────────────────────────────────
// Layer 3 · Country (Pebl-owned). The legal floor. Never customer-editable.
// ─────────────────────────────────────────────────────────────

export type FieldSchema =
  | {
      id: string
      kind: 'number'
      label: string
      unit: string
      help: string
      min?: { value: number; reason: string }
      max?: { value: number; reason: string }
      /** Takes the customer's policy default when one exists. */
      policyDefault?: keyof CustomerConfig['policyDefaults']
      default: number
    }
  | {
      id: string
      kind: 'select'
      label: string
      help: string
      options: { value: string; label: string; note?: string; warning?: string }[]
      default: string
    }

export interface CountryConfig {
  code: CountryCode
  mode: 'entity' | 'self_serve' | 'assisted'
  contractTemplateId?: string
  /** Earliest start, in business days from submission. */
  earliestStartBusinessDays?: number
  /** Annual base salary floor in local currency. */
  minAnnualSalary?: { value: number; reason: string }
  fields: FieldSchema[]
}

/** A limit whose plain-language reason is read from the dictionary when shown. */
const limit = (value: number, key: MessageKey) => ({
  value,
  get reason() {
    return t(key)
  },
})

const probation = (typical: number, max: number, cc: CountryCode): FieldSchema => ({
  id: 'probationDays',
  kind: 'number',
  get label() {
    return t('field.probation.label')
  },
  get unit() {
    return t('field.unit.days')
  },
  get help() {
    return t('field.probation.help', { typical, max })
  },
  min: limit(0, 'field.probation.negative'),
  max: limit(max, `legal.${cc}.probation` as MessageKey),
  policyDefault: 'probationDays',
  default: typical,
})

const leave = (min: number, cc: CountryCode): FieldSchema => ({
  id: 'annualLeaveDays',
  kind: 'number',
  get label() {
    return t('field.leave.label')
  },
  get unit() {
    return t('field.unit.workingDaysYear')
  },
  get help() {
    return t('field.leave.help', { min })
  },
  min: limit(min, `legal.${cc}.leave` as MessageKey),
  max: limit(40, 'field.leave.tooHigh'),
  policyDefault: 'annualLeaveDays',
  default: min,
})

const hours = (max: number, cc: CountryCode): FieldSchema => ({
  id: 'weeklyHours',
  kind: 'number',
  get label() {
    return t('field.hours.label')
  },
  get unit() {
    return t('field.unit.hoursWeek')
  },
  get help() {
    return t('field.hours.help', { max })
  },
  min: limit(10, 'field.hours.tooLow'),
  max: limit(max, `legal.${cc}.hours` as MessageKey),
  default: Math.min(40, max),
})

/** A select option whose label (and note or warning) is read from the dictionary. */
const option = (value: string, label: MessageKey, extra: { note?: MessageKey; warning?: MessageKey } = {}) => ({
  value,
  get label() {
    return t(label)
  },
  get note() {
    return extra.note && t(extra.note)
  },
  get warning() {
    return extra.warning && t(extra.warning)
  },
})

const contractType: FieldSchema = {
  id: 'contractType',
  kind: 'select',
  get label() {
    return t('field.contract.label')
  },
  get help() {
    return t('field.contract.help')
  },
  options: [
    option('indefinite', 'field.contract.indefinite'),
    option('fixed', 'field.contract.fixed', { note: 'field.contract.fixedNote' }),
  ],
  default: 'indefinite',
}

const rightToWork = (cc: CountryCode): FieldSchema => ({
  id: 'rightToWork',
  kind: 'select',
  get label() {
    return t('field.rtw.label', { country: countryName(cc) })
  },
  get help() {
    return t('field.rtw.help')
  },
  options: [
    option('citizen', 'field.rtw.citizen'),
    option('permit', 'field.rtw.permit'),
    option('sponsor', 'field.rtw.sponsor', { warning: 'field.rtw.sponsorWarning' }),
  ],
  default: 'citizen',
})

/** The standard field set: every self-serve country has these, with its own limits. */
const standardFields = (cc: CountryCode, p: [number, number], leaveMin: number, maxHours: number) => [
  contractType,
  probation(p[0], p[1], cc),
  leave(leaveMin, cc),
  hours(maxHours, cc),
  rightToWork(cc),
]

export const countryConfig: Record<CountryCode, CountryConfig> = {
  US: { code: 'US', mode: 'entity', fields: [] },
  GB: { code: 'GB', mode: 'entity', fields: [] },
  PT: {
    code: 'PT',
    mode: 'self_serve',
    contractTemplateId: 'pt-indefinite-v4',
    earliestStartBusinessDays: 10,
    minAnnualSalary: limit(12_180, 'legal.PT.minSalary'),
    fields: standardFields('PT', [90, 180], 22, 40),
  },
  DE: {
    code: 'DE',
    mode: 'self_serve',
    contractTemplateId: 'de-indefinite-v3',
    earliestStartBusinessDays: 10,
    minAnnualSalary: limit(26_500, 'legal.DE.minSalary'),
    fields: standardFields('DE', [180, 180], 20, 48),
  },
  BR: {
    code: 'BR',
    mode: 'self_serve',
    contractTemplateId: 'br-clt-v2',
    earliestStartBusinessDays: 12,
    fields: standardFields('BR', [90, 90], 22, 44),
  },
  IN: {
    code: 'IN',
    mode: 'self_serve',
    contractTemplateId: 'in-standard-v2',
    earliestStartBusinessDays: 8,
    fields: standardFields('IN', [90, 180], 15, 48),
  },
  CA: {
    code: 'CA',
    mode: 'self_serve',
    contractTemplateId: 'ca-on-v2',
    earliestStartBusinessDays: 7,
    fields: standardFields('CA', [90, 90], 10, 48),
  },
  NG: { code: 'NG', mode: 'assisted', contractTemplateId: 'ng-assisted-v1', fields: [] },
}
