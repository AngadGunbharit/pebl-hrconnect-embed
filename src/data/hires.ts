import type { CountryCode } from '../config/flags'

export type NativeHire = {
  id: string
  name: string
  title: string
  city: string
  country: CountryCode
  startDate: string
  status: string
  waiting: string
  owner: 'you' | 'employee'
}

/** Hires made in HRConnect's own flow, through Northwind's entities. Same table as EOR hires. */
export const nativeHires: NativeHire[] = [
  { id: 'chris-allen', name: 'Chris Allen', title: 'Account Executive', city: 'Chicago', country: 'US', startDate: '2027-03-08', status: 'Offer sent', waiting: 'Waiting on Chris: sign offer', owner: 'employee' },
  { id: 'hannah-wright', name: 'Hannah Wright', title: 'Support Specialist', city: 'Manchester', country: 'GB', startDate: '2027-03-15', status: 'Offer approved', waiting: 'Waiting on you: send offer letter', owner: 'you' },
]
