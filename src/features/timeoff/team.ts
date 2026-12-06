/**
 * Time off for entity employees: HRConnect's own native flow, no Pebl step.
 * Seeded so the demo opens with real work waiting: one request is Priya's to decide,
 * one is another manager's, so she sees the whole company as an admin.
 */
import { findPerson } from '../../data/people'

export const SIGNED_IN_ID = 'priya-shah'

export interface TeamRequest {
  id: string
  personId: string
  from: string
  to: string
  /** Working days. */
  days: number
  /** Stored in English, shown through leaveTypeLabel. */
  type: 'Vacation' | 'Personal'
  status: 'pending' | 'approved' | 'declined'
  /** The employee's manager, per the company's time off rule. */
  approverId: string
  requestedAt: string
  decidedAt?: string
}

export const TEAM_REQUESTS: TeamRequest[] = [
  { id: 'tr-lauren', personId: 'lauren-byrne', from: '2027-03-15', to: '2027-03-17', days: 3, type: 'Vacation', status: 'pending', approverId: 'priya-shah', requestedAt: '2027-02-12T16:20:00Z' },
  { id: 'tr-owen', personId: 'owen-price', from: '2027-03-05', to: '2027-03-05', days: 1, type: 'Personal', status: 'pending', approverId: 'tom-whitaker', requestedAt: '2027-02-14T10:05:00Z' },
]

/** Requests the signed-in user decides: she is the approver. */
export function mine(requests: TeamRequest[]): TeamRequest[] {
  return requests.filter((r) => r.status === 'pending' && r.approverId === SIGNED_IN_ID)
}

export const personName = (id: string) => findPerson(id)?.name ?? ''
