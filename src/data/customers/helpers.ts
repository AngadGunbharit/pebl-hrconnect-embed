import type { ApprovalRule } from '../../config/flags'
import { t } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

/** An approver whose role is read in the current language. */
export const approver = (personId: string, role: MessageKey) => ({
  personId,
  get role() {
    return t(role)
  },
})

/** An approval rule whose description is read in the current language. */
export const rule = (r: Omit<ApprovalRule, 'description' | 'appliesTo'> & { text: MessageKey }): ApprovalRule => {
  const { text, ...rest } = r
  return {
    ...rest,
    appliesTo: 'international_hires',
    get description() {
      return t(text)
    },
  }
}

/** Defaults every profile starts from: the complete MVP (M3). */
export const MVP_FLAGS = {
  eor_hiring: true,
  // Required MVP capability, rolled out per customer. On by default; off pauses the rollout.
  time_off_sync: true,
  contractor_conversion: false,
  ask_alfie: false,
  market_insights: false,
}

/** Field mappings every customer shares (the HRConnect ↔ Pebl contract). Profiles add their own rows. */
export const SHARED_MAPPINGS = [
  { hrconnect: 'Legal first and last name', pebl: 'employee.legal_name', owner: 'HRConnect' },
  { hrconnect: 'Personal email', pebl: 'employee.personal_email', owner: 'HRConnect' },
  { hrconnect: 'Job title', pebl: 'role.title', owner: 'Customer' },
  { hrconnect: 'Department', pebl: 'role.department', owner: 'Customer' },
  { hrconnect: 'Manager', pebl: 'reporting.manager_id', owner: 'Customer' },
  { hrconnect: 'Base salary', pebl: 'compensation.base_annual', owner: 'Customer' },
  { hrconnect: 'Start date', pebl: 'employment.start_date', owner: 'Customer proposes, Pebl confirms' },
  { hrconnect: 'Work country', pebl: 'employment.country', owner: 'Pebl (country rules)' },
  { hrconnect: 'Hire status', pebl: 'hire.status (event)', owner: 'Pebl' },
  { hrconnect: 'Time off request', pebl: 'leave.request', owner: 'Employee, approved by manager' },
]
