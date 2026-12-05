/**
 * Guardrails. Every error explains the rule in plain language.
 * Legal limits come from the country layer of config/flags.ts, never from the customer.
 */
import { countryConfig, customer, type CountryCode, type FieldSchema } from '../../config/flags'
import { addBusinessDays, formatDate, toISODate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { countries } from '../../data/countries'

export interface HireForm {
  firstName: string
  lastName: string
  personalEmail: string
  title: string
  department: string
  managerId: string
  city: string
  startDate: string
  salary: number
  includePopularBenefit: boolean
  terms: Record<string, string | number>
}

export type Errors = Partial<Record<string, string>>

const SENIOR = /\b(senior|staff|principal|lead|head|director)\b/i

/** Adjusts a field's legal limits for the role, e.g. long probation only for senior roles in Portugal. */
export function effectiveField(field: FieldSchema, country: CountryCode, title: string): FieldSchema {
  if (field.kind === 'number' && field.id === 'probationDays' && country === 'PT' && !SENIOR.test(title)) {
    return { ...field, max: { value: 90, reason: 'Portuguese law allows up to 90 days of probation for this kind of role. 180 days is only for senior or technical roles.' } }
  }
  return field
}

/** The starting value: the customer's policy when it sits above the legal floor, otherwise the legal default. */
export function initialTermValue(field: FieldSchema): string | number {
  if (field.kind === 'number' && field.policyDefault) {
    const policy = customer.policyDefaults[field.policyDefault]
    const aboveFloor = !field.min || policy >= field.min.value
    const belowCap = !field.max || policy <= field.max.value
    if (aboveFloor && belowCap) return policy
  }
  return field.default
}

export function validateField(field: FieldSchema, value: string | number | undefined): string | undefined {
  if (field.kind !== 'number') return undefined
  if (value === '' || value === undefined || Number.isNaN(Number(value))) return `Enter the ${field.label.toLowerCase()} in ${field.unit}.`
  const n = Number(value)
  if (field.min && n < field.min.value) return `${n} ${field.unit} is below the legal minimum of ${field.min.value}. ${field.min.reason}`
  if (field.max && n > field.max.value) return `${n} ${field.unit} is above the limit of ${field.max.value}. ${field.max.reason}`
  return undefined
}

export function earliestStart(country: CountryCode, now: string): string {
  return toISODate(addBusinessDays(now, countryConfig[country].earliestStartBusinessDays ?? 10))
}

export function validateStep(step: number, form: HireForm, country: CountryCode, now: string): Errors {
  const errors: Errors = {}
  const cfg = countryConfig[country]
  const c = countries[country]

  if (step === 0) {
    if (!form.firstName.trim()) errors.firstName = 'Enter a first name.'
    if (!form.lastName.trim()) errors.lastName = 'Enter a last name.'
    if (!/^\S+@\S+\.\S+$/.test(form.personalEmail)) errors.personalEmail = 'Enter a personal email. Pebl sends the contract here before the work email exists.'
    if (!form.title.trim()) errors.title = 'Enter a job title.'
    const earliest = earliestStart(country, now)
    if (!form.startDate) errors.startDate = 'Pick a start date.'
    else if (form.startDate < earliest)
      errors.startDate = `The earliest possible start is ${formatDate(earliest)}. Pebl needs about ${cfg.earliestStartBusinessDays} business days to register the employment in ${c.name}.`
  }

  if (step === 1) {
    if (!form.salary || form.salary <= 0) errors.salary = 'Enter an annual base salary.'
    else if (cfg.minAnnualSalary && form.salary < cfg.minAnnualSalary.value)
      errors.salary = `${formatMoney(form.salary, c.currency)} is below the legal minimum. ${cfg.minAnnualSalary.reason}`
  }

  if (step === 2) {
    for (const f of cfg.fields) {
      const err = validateField(effectiveField(f, country, form.title), form.terms[f.id])
      if (err) errors[f.id] = err
    }
  }

  return errors
}
