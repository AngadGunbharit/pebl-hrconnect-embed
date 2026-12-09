import { useLiveNow } from '../app/liveClock'
import { getLocale, intlLocale, t } from '../i18n'

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlLocale(), { timeZone: 'UTC', ...opts })

/** "9:04:12 am": English keeps the lower-case house style. */
function timeWithSeconds(d: Date): string {
  const out = fmt({ hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(d)
  return getLocale() === 'en' ? out.toLowerCase().replace(/\s+(?=[ap]m)/, '\u202f') : out
}

/** A small analog face; the hands follow the demo time. */
function ClockFace({ now }: { now: Date }) {
  const h = now.getUTCHours() % 12
  const m = now.getUTCMinutes()
  const s = now.getUTCSeconds()
  const hand = (deg: number, length: number, className: string, width: number) => (
    <line x1="16" y1="16" x2="16" y2={16 - length} strokeWidth={width} strokeLinecap="round" className={className} transform={`rotate(${deg} 16 16)`} />
  )
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden>
      <circle cx="16" cy="16" r="14.5" className="fill-surface stroke-slate-300" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="16" y1="3.5" x2="16" y2={i % 3 === 0 ? 6 : 5} strokeWidth="1.2" strokeLinecap="round" className="stroke-slate-400" transform={`rotate(${i * 30} 16 16)`} />
      ))}
      {hand((h + m / 60) * 30, 7, 'stroke-slate-900', 2)}
      {hand((m + s / 60) * 6, 10, 'stroke-slate-700', 1.5)}
      {hand(s * 6, 11, 'stroke-brand-600', 1)}
      <circle cx="16" cy="16" r="1.4" className="fill-brand-600" />
    </svg>
  )
}

/** The demo clock in the top bar: a live, ticking time on the demo's own day. */
export function DemoClock() {
  const now = useLiveNow()
  const day = fmt({ weekday: 'short', month: 'short', day: 'numeric' }).format(now)
  return (
    <div
      role="timer"
      aria-label={`${t('shell.demoClock')}: ${fmt({ weekday: 'long', month: 'long', day: 'numeric' }).format(now)}, ${timeWithSeconds(now)}`}
      className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-3.5"
    >
      <ClockFace now={now} />
      <div className="leading-tight" aria-hidden>
        <div className="text-sm font-semibold tabular-nums text-slate-900">{timeWithSeconds(now)}</div>
        <div className="text-[11px] text-slate-500">{day}</div>
      </div>
    </div>
  )
}
