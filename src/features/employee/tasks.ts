/**
 * Onboarding has two tracks that never block each other:
 *
 * 1. Employment (Pebl, statutory): what the law and payroll need. Entered in Pebl's flow,
 *    inside Maria's view. The customer sees that each task is complete, never the details.
 *    These decide employment readiness and the hire status.
 * 2. Operational (the customer's template): orientation, training, access.
 *    These decide operational readiness only. They never change employment or payroll status.
 */
import { ONBOARDING_TEMPLATES, type CompanyTaskOwner, type TemplateId, type TemplateTask } from '../../config/flags'
import { t } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

export interface TaskField {
  id: string
  label: string
  /** Sample value, so the presenter can submit in one tap. Never real data. */
  sample: string
  kind?: 'text' | 'select'
  options?: string[]
}

export interface EmployeeTask {
  id: string
  label: string
  detail: string
  /** Bank and ID details are sensitive: they go to Pebl only. */
  sensitive?: boolean
  fields: TaskField[]
}

/** A field whose label (and options) are read from the dictionary: task.<task>.<field>. */
const field = (task: string, id: string, sample: string): TaskField => ({
  id,
  sample,
  get label() {
    return t(`task.${task}.${id}` as MessageKey)
  },
})

/** A select: options are dictionary keys; the sample is the first option, in the current language. */
const select = (task: string, id: string, options: string[]): TaskField => ({
  id,
  kind: 'select',
  get label() {
    return t(`task.${task}.${id}` as MessageKey)
  },
  get options() {
    return options.map((o) => t(`task.${task}.opt.${o}` as MessageKey))
  },
  get sample() {
    return this.options![0]
  },
})

const task = (id: string, fields: TaskField[], sensitive = false): EmployeeTask => ({
  id,
  fields,
  ...(sensitive ? { sensitive } : {}),
  get label() {
    return t(`task.${id}.label` as MessageKey)
  },
  get detail() {
    return t(`task.${id}.detail` as MessageKey)
  },
})

// Sample values are placeholders, never real data.
export const EMPLOYEE_TASKS: EmployeeTask[] = [
  task('personal', [
    field('personal', 'address', 'Rua das Flores 12, 1200-195 Lisboa'),
    field('personal', 'phone', '+351 912 345 678'),
    field('personal', 'emergency', 'João Costa, +351 913 222 111'),
  ]),
  task('bank', [field('bank', 'holder', 'Maria Costa'), field('bank', 'iban', 'PT50 0000 0000 0000 0000 0000 0')], true),
  task('nif', [field('nif', 'nif', '000 000 000'), field('nif', 'niss', '00000000000')]),
  task('id', [select('id', 'doc', ['citizen', 'passport', 'permit']), field('id', 'number', '00000000 0 ZZ0')], true),
  task('benefits', [select('benefits', 'plan', ['standard', 'family', 'decline']), select('benefits', 'meal', ['card', 'salary'])]),
]

export const TASK_COUNT = EMPLOYEE_TASKS.length

export function tasksLeft(done: string[]): number {
  return EMPLOYEE_TASKS.filter((t) => !done.includes(t.id)).length
}

// ── Operational track: the customer's versioned template ──

export interface CompanyTask {
  id: string
  owner: CompanyTaskOwner
  /** Due on this day, counted from the start date (day 1). */
  dueDay: number
  label: string
  detail: string
}

const STATUTORY_IDS = new Set(EMPLOYEE_TASKS.map((x) => x.id))

/** The template pinned to a hire, with any tasks the customer's configuration added for her department. */
export interface PinnedTemplate {
  id: TemplateId
  version: number
  extra: TemplateTask[]
}

/** Pin a template to a hire. Added tasks for another department are left out; each added task bumps the version. */
export function pinTemplate(id: TemplateId, added: TemplateTask[] = [], department?: string): PinnedTemplate {
  const extra = added.filter((x) => !x.department || x.department === department)
  return { id, version: ONBOARDING_TEMPLATES[id].version + added.length, extra }
}

/**
 * The company tasks for a template. A customer task can never replace a statutory one:
 * any id that clashes with a Pebl employment task is dropped.
 */
export function companyTasks(template: PinnedTemplate): CompanyTask[] {
  return [...ONBOARDING_TEMPLATES[template.id].tasks, ...(template.extra ?? [])]
    .filter((x) => !STATUTORY_IDS.has(x.id))
    .map((x) => ({
      ...x,
      get label() {
        return t(`ctask.${x.id}.label` as MessageKey)
      },
      get detail() {
        return t(`ctask.${x.id}.detail` as MessageKey)
      },
    }))
}

/** Label of any onboarding task, Pebl or company, by id. */
export function taskLabel(id: string): string {
  const pebl = EMPLOYEE_TASKS.find((x) => x.id === id)
  return pebl ? pebl.label : t(`ctask.${id}.label` as MessageKey)
}

export function templateName(id: TemplateId): string {
  return t(`template.${id}` as MessageKey)
}

export function ownerLabel(owner: CompanyTaskOwner, employeeName: string, managerName: string): string {
  return owner === 'employee' ? employeeName : owner === 'manager' ? managerName : t('ctask.owner.it')
}

export interface Readiness {
  /** Contract signed and every Pebl task done: legally ready to be employed. */
  employment: { done: number; total: number; signed: boolean; ready: boolean }
  /** The customer's own checklist. Informational: never blocks employment. */
  operational: { done: number; total: number; ready: boolean }
}

export function readiness(h: { tasksDone: string[]; companyTasksDone: string[]; companyTemplate: PinnedTemplate; signed: boolean }): Readiness {
  const pebl = EMPLOYEE_TASKS.length - tasksLeft(h.tasksDone)
  const company = companyTasks(h.companyTemplate)
  const companyDone = company.filter((x) => h.companyTasksDone.includes(x.id)).length
  return {
    employment: { done: pebl, total: EMPLOYEE_TASKS.length, signed: h.signed, ready: h.signed && pebl === EMPLOYEE_TASKS.length },
    operational: { done: companyDone, total: company.length, ready: companyDone === company.length },
  }
}
