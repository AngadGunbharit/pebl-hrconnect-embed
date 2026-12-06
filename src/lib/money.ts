import { intlLocale } from '../i18n'

export function formatMoney(amount: number, currency: string, opts: { compact?: boolean } = {}): string {
  return new Intl.NumberFormat(intlLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: opts.compact ? 1 : 0,
    minimumFractionDigits: 0,
    notation: opts.compact ? 'compact' : 'standard',
  }).format(amount)
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat(intlLocale()).format(n)
}
