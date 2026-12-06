/**
 * Maria's onboarding tasks. Entered in Pebl's flow, inside her employee view.
 * Northwind Labs sees that each task is complete, never the details.
 */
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
