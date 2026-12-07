import type { CountryCode } from '../config/flags'
import { t } from '../i18n'
import type { MessageKey } from '../i18n/en'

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
  /** When the candidate was selected, and when each finished phase ended (hire accepted, contract, ready). */
  selectedOn: string
  phaseEnds: string[]
}

/** Status and waiting text are dictionary keys, read when shown, so they follow the language picker. */
const native = (h: Omit<NativeHire, 'status' | 'waiting'>, status: MessageKey, waiting: MessageKey): NativeHire =>
  Object.defineProperties(h, {
    status: { get: () => t(status), enumerable: true },
    waiting: { get: () => t(waiting), enumerable: true },
  }) as NativeHire

/** Hires made in HRConnect's own flow, through Northwind's entities. Same table as EOR hires. */
export const nativeHires: NativeHire[] = [
  native({ id: 'chris-allen', name: 'Chris Allen', title: 'Account Executive', city: 'Chicago', country: 'US', startDate: '2027-03-08', owner: 'employee', selectedOn: '2027-02-01', phaseEnds: ['2027-02-08'] }, 'native.offerSent', 'native.waitChris'),
  native({ id: 'hannah-wright', name: 'Hannah Wright', title: 'Support Specialist', city: 'Manchester', country: 'GB', startDate: '2027-03-15', owner: 'you', selectedOn: '2027-02-08', phaseEnds: ['2027-02-12'] }, 'native.offerApproved', 'native.waitYouSend'),
]
