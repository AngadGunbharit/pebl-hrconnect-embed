/**
 * Guardrails. Every error explains the rule in plain language.
 * Legal limits come from the country layer of config/flags.ts, never from the customer.
 */
import { countryConfig, customer, type CountryCode, type FieldSchema } from '../../config/flags'
import { addBusinessDays, formatDate, toISODate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { countries } from '../../data/countries'
import { SENIOR_TITLE as SENIOR } from '../quote/feasibility'
import { intlLocale, t } from '../../i18n'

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


/** Adjusts a field's legal limits for the role, e.g. long probation only for senior roles in Portugal. */
export function effectiveField(field: FieldSchema, country: CountryCode, title: string): FieldSchema {
  if (field.kind === 'number' && field.id === 'probationDays' && country === 'PT' && !SENIOR.test(title)) {
    return { ...field, max: { value: 90, reason: t('legal.PT.probationJunior') } }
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
  if (value === '' || value === undefined || Number.isNaN(Number(value))) return t('validate.enterField', { label: field.label.toLocaleLowerCase(intlLocale()), unit: field.unit })
  const n = Number(value)
  if (field.min && n < field.min.value) return t('validate.belowMin', { n, unit: field.unit, min: field.min.value, reason: field.min.reason })
  if (field.max && n > field.max.value) return t('validate.aboveMax', { n, unit: field.unit, max: field.max.value, reason: field.max.reason })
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
    if (!form.firstName.trim()) errors.firstName = t('validate.firstName')
    if (!form.lastName.trim()) errors.lastName = t('validate.lastName')
    if (!/^\S+@\S+\.\S+$/.test(form.personalEmail)) errors.personalEmail = t('validate.email')
    if (!form.title.trim()) errors.title = t('validate.title')
    const earliest = earliestStart(country, now)
    if (!form.startDate) errors.startDate = t('validate.startDate')
    else if (form.startDate < earliest)
      errors.startDate = t('validate.tooEarly', { date: formatDate(earliest), days: cfg.earliestStartBusinessDays ?? 10, country: c.name })
  }

  if (step === 1) {
    if (!form.salary || form.salary <= 0) errors.salary = t('validate.salary')
    else if (cfg.minAnnualSalary && form.salary < cfg.minAnnualSalary.value)
      errors.salary = t('validate.salaryBelowMin', { amount: formatMoney(form.salary, c.currency), reason: cfg.minAnnualSalary.reason })
  }

  if (step === 2) {
    for (const f of cfg.fields) {
      const err = validateField(effectiveField(f, country, form.title), form.terms[f.id])
      if (err) errors[f.id] = err
    }
  }

  return errors
}
