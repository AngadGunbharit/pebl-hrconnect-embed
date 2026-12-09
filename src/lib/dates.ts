// All dates are handled in UTC so the demo looks the same on every machine.
// Formatting follows the chosen language (src/i18n).
import { getLocale, intlLocale } from '../i18n'

export type ISODate = string // 'YYYY-MM-DD'

export function toISODate(d: Date): ISODate {
  return d.toISOString().slice(0, 10)
}

export function parseDate(s: string): Date {
  return new Date(s.length === 10 ? `${s}T00:00:00Z` : s)
}

function isWeekend(d: Date): boolean {
  const day = d.getUTCDay()
  return day === 0 || day === 6
}

export function addBusinessDays(from: string | Date, days: number): Date {
  const d = new Date(typeof from === 'string' ? parseDate(from) : from)
  let added = 0
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (!isWeekend(d)) added++
  }
  return d
}

export function businessDaysBetween(from: string | Date, to: string | Date): number {
  const a = typeof from === 'string' ? parseDate(from) : new Date(from)
  const b = typeof to === 'string' ? parseDate(to) : to
  a.setUTCHours(0, 0, 0, 0)
  let count = 0
  const d = new Date(a)
  while (d < b) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (!isWeekend(d) && d <= b) count++
  }
  return count
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlLocale(), { timeZone: 'UTC', ...opts })

/** "Mon, Mar 1, 2027" */
export function formatDate(s: string | Date): string {
  return fmt({ weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(
    typeof s === 'string' ? parseDate(s) : s,
  )
}

/** "Mar 1" */
export function formatShortDate(s: string | Date): string {
  return fmt({ month: 'short', day: 'numeric' }).format(typeof s === 'string' ? parseDate(s) : s)
}

/** "Monday, February 15" */
export function formatLongDay(s: string | Date): string {
  return fmt({ weekday: 'long', month: 'long', day: 'numeric' }).format(typeof s === 'string' ? parseDate(s) : s)
}

/** "Monday, Feb 15 · 9:04 am" */
export function formatClock(s: string): string {
  const d = parseDate(s)
  const day = fmt({ weekday: 'long', month: 'short', day: 'numeric' }).format(d)
  return `${day} · ${formatTime(d)}`
}

/** "9:04 am" (English keeps the lower-case house style; other languages their own). */
export function formatTime(s: string | Date): string {
  const out = fmt({ hour: 'numeric', minute: '2-digit' }).format(typeof s === 'string' ? parseDate(s) : s)
  return getLocale() === 'en' ? out.toLowerCase().replace(' ', ' ') : out
}
