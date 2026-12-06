import type { CountryCode } from '../config/flags'
import { t } from '../i18n'

/** Contractors Northwind pays through HRConnect Payments. Illustrative. */
export interface Contractor {
  id: string
  name: string
  role: string
  city: string
  country: CountryCode
  /** Monthly invoice, local currency. */
  monthlyFee: number
  since: string
  managerId: string
  signals: {
    fullTime: boolean
    overAYear: boolean
    managedDaily: boolean
    companyEquipment: boolean
    exclusive: boolean
  }
}

export const contractors: Contractor[] = [
  {
    id: 'ana-ribeiro',
    name: 'Ana Ribeiro',
    role: 'Backend Engineer',
    city: 'São Paulo',
    country: 'BR',
    monthlyFee: 22_000,
    since: '2024-11-04',
    managerId: 'tom-whitaker',
    signals: { fullTime: true, overAYear: true, managedDaily: true, companyEquipment: true, exclusive: true },
  },
  {
    id: 'lucas-almeida',
    name: 'Lucas Almeida',
    role: 'Data Analyst',
    city: 'Rio de Janeiro',
    country: 'BR',
    monthlyFee: 15_000,
    since: '2025-08-18',
    managerId: 'emily-zhang',
    signals: { fullTime: true, overAYear: true, managedDaily: true, companyEquipment: false, exclusive: true },
  },
  {
    id: 'beatriz-santos',
    name: 'Beatriz Santos',
    role: 'Brand Illustrator',
    city: 'Florianópolis',
    country: 'BR',
    monthlyFee: 6_500,
    since: '2026-06-01',
    managerId: 'jordan-blake',
    signals: { fullTime: false, overAYear: false, managedDaily: false, companyEquipment: false, exclusive: false },
  },
]

/** The five misclassification signs, in display order. Text: signal.<key> in the dictionary. */
export const SIGNALS: (keyof Contractor['signals'])[] = ['fullTime', 'overAYear', 'managedDaily', 'companyEquipment', 'exclusive']

export const signalLabel = (s: keyof Contractor['signals']) => t(`signal.${s}`)

export function contractorRisk(k: Contractor): { level: 'high' | 'medium' | 'low'; count: number } {
  const count = Object.values(k.signals).filter(Boolean).length
  return { level: count >= 3 ? 'high' : count === 2 ? 'medium' : 'low', count }
}
