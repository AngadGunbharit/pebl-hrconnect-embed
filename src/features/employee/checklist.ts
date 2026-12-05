import type { Hire } from '../tracker/status'
import { hasReached } from '../tracker/status'

export interface ChecklistItem {
  id: string
  label: string
  detail: string
  /** Who this item is for, from the employee's point of view. */
  owner: 'you' | 'northwind' | 'pebl'
}

/** Maria's onboarding checklist. Country items come from Pebl; equipment from Northwind. */
export function checklistFor(hire: Hire): ChecklistItem[] {
  const items: ChecklistItem[] = [
    { id: 'bank', label: 'Add your bank details', detail: 'Your IBAN, for salary paid 14 times a year.', owner: 'you' },
    { id: 'nif', label: 'Add your tax number (NIF)', detail: 'Pebl registers you with Portuguese tax and social security.', owner: 'you' },
    { id: 'id', label: 'Upload your ID', detail: 'Citizen card or passport, to confirm your right to work.', owner: 'you' },
  ]
  if (hire.includePopularBenefit) {
    items.push({ id: 'health', label: 'Choose your health plan', detail: 'Private health insurance, paid by Northwind Labs.', owner: 'you' })
  }
  items.push({ id: 'laptop', label: 'Confirm your laptop delivery address', detail: 'Northwind ships your MacBook before day one.', owner: 'you' })
  return items
}

/** Checklist is open once the contract is signed. */
export function checklistOpen(hire: Hire): boolean {
  return hasReached(hire, 'signed')
}
