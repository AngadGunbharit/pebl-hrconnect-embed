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
 */

export type CountryCode = 'US' | 'GB' | 'PT' | 'DE' | 'BR' | 'IN' | 'CA' | 'NG'

// ─────────────────────────────────────────────────────────────
// Layer 1 · Partner (HRConnect). Set once, applies to 4,000+ customers.
// ─────────────────────────────────────────────────────────────

export type ModuleId = 'eor_hiring' | 'time_off_sync' | 'contractor_conversion' | 'ask_alfie'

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
  enabledModules: ['eor_hiring', 'time_off_sync', 'contractor_conversion', 'ask_alfie'],
  entryPoints: ['people.add_employee', 'hiring.new_hire', 'reports.headcount'],
  supportRouting: {
    hrisQuestions: 'HRConnect support',
    employmentQuestions: 'Pebl HR specialist (named, per employee)',
  },
}

// ─────────────────────────────────────────────────────────────
// Layer 2 · Customer (Northwind Labs). Priya turns these on herself.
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
  /** Inline advice: market pay, start-date risk, what similar companies do. */
  consultant_alerts: boolean
}

export type FlagKey = keyof CustomerFlags

export interface ApprovalRule {
  id: string
  description: string
  /** Applies when annual cost in USD is above this amount. */
  thresholdUsd: number
  appliesTo: 'international_hires'
  approvers: { personId: string; role: string }[]
}

export interface CustomerConfig {
  id: string
  name: string
  flags: CustomerFlags
  approvalRules: ApprovalRule[]
  whoCanHire: string[]
  /** Company policy defaults. Must sit at or above each country's legal floor. */
  policyDefaults: {
    annualLeaveDays: number
    probationDays: number
  }
}

export const customer: CustomerConfig = {
  id: 'northwind-labs',
  name: 'Northwind Labs',
  flags: {
    eor_hiring: true,
    time_off_sync: false,
    contractor_conversion: false,
    ask_alfie: false,
    consultant_alerts: true,
  },
  approvalRules: [
    {
      id: 'intl-over-50k',
      description: 'International hires over $50,000 a year go to Finance, then Head of People.',
      thresholdUsd: 50_000,
      appliesTo: 'international_hires',
      approvers: [
        { personId: 'dana-lee', role: 'Finance' },
        { personId: 'priya-shah', role: 'Head of People' },
      ],
    },
  ],
  whoCanHire: ['Head of People', 'People Operations'],
  policyDefaults: {
    annualLeaveDays: 25,
    probationDays: 90,
  },
}

/** Labels for Settings and the demo drawer. `available` = built in this prototype. */
export const FLAG_META: Record<FlagKey, { label: string; description: string; available: boolean }> = {
  eor_hiring: {
    label: 'International hiring',
    description: 'Hire in countries where you have no entity, through Pebl as employer of record.',
    available: true,
  },
  time_off_sync: {
    label: 'Time off sync',
    description: 'Manage time off for international employees here, synced to their local payroll.',
    available: true,
  },
  consultant_alerts: {
    label: 'Consultant alerts',
    description: 'Inline advice on pay, start dates and what similar companies do.',
    available: true,
  },
  contractor_conversion: {
    label: 'Contractor conversion',
    description: 'Spot contractors at misclassification risk and see the cost to convert them.',
    available: true,
  },
  ask_alfie: {
    label: 'Ask Alfie',
    description: 'Describe a hire in one sentence and get a pre-filled hire flow.',
    available: false,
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

const probation = (typical: number, max: number, reason: string): FieldSchema => ({
  id: 'probationDays',
  kind: 'number',
  label: 'Probation period',
  unit: 'days',
  help: `Typical: ${typical} days. Legal maximum: ${max} days.`,
  min: { value: 0, reason: 'Probation cannot be negative.' },
  max: { value: max, reason },
  policyDefault: 'probationDays',
  default: typical,
})

const leave = (min: number, reason: string): FieldSchema => ({
  id: 'annualLeaveDays',
  kind: 'number',
  label: 'Paid annual leave',
  unit: 'working days a year',
  help: `Legal minimum: ${min} working days.`,
  min: { value: min, reason },
  max: { value: 40, reason: 'Above 40 days is unusual. Talk to your Pebl specialist first.' },
  policyDefault: 'annualLeaveDays',
  default: min,
})

const hours = (max: number, reason: string): FieldSchema => ({
  id: 'weeklyHours',
  kind: 'number',
  label: 'Working hours',
  unit: 'hours a week',
  help: `Legal maximum: ${max} hours.`,
  min: { value: 10, reason: 'Below 10 hours a week, talk to your Pebl specialist about part-time rules.' },
  max: { value: max, reason },
  default: Math.min(40, max),
})

const contractType: FieldSchema = {
  id: 'contractType',
  kind: 'select',
  label: 'Contract type',
  help: 'Most companies hire on indefinite contracts.',
  options: [
    { value: 'indefinite', label: 'Indefinite (permanent)' },
    {
      value: 'fixed',
      label: 'Fixed term',
      note: 'Fixed-term contracts need a lawful reason, such as covering a leave of absence.',
    },
  ],
  default: 'indefinite',
}

const rightToWork = (country: string): FieldSchema => ({
  id: 'rightToWork',
  kind: 'select',
  label: `Right to work in ${country}`,
  help: 'Pebl checks documents during onboarding. This tells us which route to plan for.',
  options: [
    { value: 'citizen', label: 'Citizen or permanent resident' },
    { value: 'permit', label: 'Has a valid work permit' },
    {
      value: 'sponsor',
      label: 'Needs visa sponsorship',
      warning: 'Visa sponsorship adds 4 to 8 weeks. Your start date would move.',
    },
  ],
  default: 'citizen',
})

export const countryConfig: Record<CountryCode, CountryConfig> = {
  US: { code: 'US', mode: 'entity', fields: [] },
  GB: { code: 'GB', mode: 'entity', fields: [] },
  PT: {
    code: 'PT',
    mode: 'self_serve',
    contractTemplateId: 'pt-indefinite-v4',
    earliestStartBusinessDays: 10,
    minAnnualSalary: {
      value: 12_180,
      reason: 'Portugal has a national minimum wage of about €870 a month, paid 14 times a year (€12,180).',
    },
    fields: [
      contractType,
      probation(
        90,
        180,
        'Portuguese law allows up to 180 days of probation, and only for senior or technical roles. Most companies use 90.',
      ),
      leave(22, 'Portuguese law requires at least 22 working days of paid leave a year.'),
      hours(40, 'Portuguese law caps the normal working week at 40 hours.'),
      rightToWork('Portugal'),
    ],
  },
  DE: {
    code: 'DE',
    mode: 'self_serve',
    contractTemplateId: 'de-indefinite-v3',
    earliestStartBusinessDays: 10,
    minAnnualSalary: { value: 26_500, reason: 'Germany has a statutory minimum wage of about €12.80 an hour.' },
    fields: [
      contractType,
      probation(180, 180, 'German law caps probation at 6 months (about 180 days).'),
      leave(20, 'German law requires at least 20 working days of paid leave on a 5-day week.'),
      hours(48, 'German law caps the working week at 48 hours.'),
      rightToWork('Germany'),
    ],
  },
  BR: {
    code: 'BR',
    mode: 'self_serve',
    contractTemplateId: 'br-clt-v2',
    earliestStartBusinessDays: 12,
    fields: [
      contractType,
      probation(90, 90, 'Brazilian law caps the trial period (contrato de experiência) at 90 days.'),
      leave(22, 'Brazilian law requires 30 calendar days of paid vacation, about 22 working days.'),
      hours(44, 'Brazilian law caps the working week at 44 hours.'),
      rightToWork('Brazil'),
    ],
  },
  IN: {
    code: 'IN',
    mode: 'self_serve',
    contractTemplateId: 'in-standard-v2',
    earliestStartBusinessDays: 8,
    fields: [
      contractType,
      probation(90, 180, 'Probation in India is usually capped at 6 months in practice.'),
      leave(15, 'Most Indian states require at least 15 working days of paid leave.'),
      hours(48, 'Indian law caps the working week at 48 hours.'),
      rightToWork('India'),
    ],
  },
  CA: {
    code: 'CA',
    mode: 'self_serve',
    contractTemplateId: 'ca-on-v2',
    earliestStartBusinessDays: 7,
    fields: [
      contractType,
      probation(90, 90, 'In Ontario, the statutory probation period is up to 3 months.'),
      leave(10, 'Ontario requires at least 2 weeks (10 working days) of vacation.'),
      hours(48, 'Ontario caps the working week at 48 hours without an agreement.'),
      rightToWork('Canada'),
    ],
  },
  NG: { code: 'NG', mode: 'assisted', contractTemplateId: 'ng-assisted-v1', fields: [] },
}
