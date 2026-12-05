/**
 * Maria's onboarding tasks. Entered in Pebl's flow, inside her employee view.
 * Northwind Labs sees that each task is complete, never the details.
 */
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

export const EMPLOYEE_TASKS: EmployeeTask[] = [
  {
    id: 'personal',
    label: 'Personal details',
    detail: 'Address, phone and emergency contact.',
    fields: [
      { id: 'address', label: 'Home address', sample: 'Rua das Flores 12, 1200-195 Lisboa' },
      { id: 'phone', label: 'Mobile phone', sample: '+351 912 345 678' },
      { id: 'emergency', label: 'Emergency contact', sample: 'João Costa, +351 913 222 111' },
    ],
  },
  {
    id: 'bank',
    label: 'Bank account',
    detail: 'Where your salary is paid, 14 times a year.',
    sensitive: true,
    fields: [
      { id: 'holder', label: 'Account holder', sample: 'Maria Costa' },
      { id: 'iban', label: 'IBAN', sample: 'PT50 0000 0000 0000 0000 0000 0' },
    ],
  },
  {
    id: 'nif',
    label: 'Tax number (NIF)',
    detail: 'Pebl registers you with Portuguese tax and social security.',
    fields: [
      { id: 'nif', label: 'NIF', sample: '000 000 000' },
      { id: 'niss', label: 'Social security number (NISS)', sample: '00000000000' },
    ],
  },
  {
    id: 'id',
    label: 'ID and right to work',
    detail: 'Confirms you can work in Portugal.',
    sensitive: true,
    fields: [
      { id: 'doc', label: 'Document type', sample: 'Citizen card (Cartão de Cidadão)', kind: 'select', options: ['Citizen card (Cartão de Cidadão)', 'Passport', 'Residence permit'] },
      { id: 'number', label: 'Document number', sample: '00000000 0 ZZ0' },
    ],
  },
  {
    id: 'benefits',
    label: 'Benefits enrollment',
    detail: 'Health plan and meal allowance.',
    fields: [
      { id: 'plan', label: 'Health plan', sample: 'Standard (you only)', kind: 'select', options: ['Standard (you only)', 'Family (you and dependants)', 'Decline'] },
      { id: 'meal', label: 'Meal allowance', sample: 'Meal card', kind: 'select', options: ['Meal card', 'Paid with salary'] },
    ],
  },
]

export const TASK_COUNT = EMPLOYEE_TASKS.length

export function tasksLeft(done: string[]): number {
  return EMPLOYEE_TASKS.filter((t) => !done.includes(t.id)).length
}
