/**
 * Candidates in pipeline: business days from "candidate selected" to "ready to start",
 * one row per candidate in progress, entity and EOR on the same scale. Measured from
 * the demo clock, not targets. The phase under way is a tint with a dashed edge.
 */
import { Avatar, Badge, Card } from '../../components/ui'
import { DEMO_START } from '../../data/company'
import { countries } from '../../data/countries'
import { nativeHires } from '../../data/hires'
import { formatShortDate } from '../../lib/dates'
import { countWorkingDays } from '../timeoff/requests'
import { useHrHire } from '../sync/SyncStatus'
import { hireName, type Hire, type HireStatus } from '../tracker/status'
import { useStore } from '../../app/store'
import { t } from '../../i18n'

const PHASE_KEYS = ['outcome.accepted', 'outcome.contract', 'outcome.ready'] as const
/** Fixed tones, distinct in light and dark: deep, mid and light teal, each with readable text. */
const TONES = [
  { bg: '#115e59', text: '#ffffff' },
  { bg: '#2bb3a3', text: '#042f2e' },
  { bg: '#7dd9cb', text: '#042f2e' },
]
const MIN_SCALE = 15

/** Business days between two moments, not counting the first day. */
const bizDays = (from: string, to: string) => Math.max(0, countWorkingDays(from.slice(0, 10), to.slice(0, 10)) - 1)

/** Finished phases plus the one under way, in business days. */
function phasesFrom(selectedOn: string, ends: string[], now: string) {
  const done: number[] = []
  let from = selectedOn
  for (const at of ends.slice(0, 3)) {
    done.push(bizDays(from, at))
    from = at
  }
  const current = done.length < 3 ? bizDays(from, now) : 0
  return { done, current, total: done.reduce((a, b) => a + b, 0) + current }
}

/** For the EOR hire: each phase ends when it first reaches contract ready, signed, then onboarding. */
const PHASE_ENDS: HireStatus[] = ['contract_ready', 'signed', 'onboarding']
const hireEnds = (h: Hire) => PHASE_ENDS.map((s) => h.history.find((x) => x.status === s)?.at).filter((x): x is string => !!x)

interface Row {
  id: string
  name: string
  where: string
  eor: boolean
  startDate: string
  done: number[]
  current: number
  total: number
}

export function PipelineCard() {
  const { state } = useStore()
  const hire = useHrHire()
  const rows: Row[] = []
  if (hire && hire.status !== 'cancelled' && hire.status !== 'draft') {
    rows.push({ id: 'eor', name: hireName(hire), where: countries[hire.country].name, eor: true, startDate: hire.startDate, ...phasesFrom(DEMO_START, hireEnds(hire), state.now) })
  }
  for (const h of [...nativeHires].sort((a, b) => a.startDate.localeCompare(b.startDate))) {
    rows.push({ id: h.id, name: h.name, where: countries[h.country].name, eor: false, startDate: h.startDate, ...phasesFrom(h.selectedOn, h.phaseEnds, state.now) })
  }
  const scale = Math.max(MIN_SCALE, ...rows.map((r) => r.total))

  return (
    <Card className="p-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-slate-900">{t('pipeline.title')}</h2>
          <p className="mt-0.5 text-xs text-slate-600">{t('pipeline.sub')}</p>
        </div>
        <ul className="flex flex-wrap gap-4 text-xs text-slate-600" aria-label={t('outcome.legend')}>
          {PHASE_KEYS.map((k, i) => (
            <li key={k} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: TONES[i].bg }} /> {t(k)}
            </li>
          ))}
        </ul>
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">{t('pipeline.empty')}</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {rows.map((r) => (
            <PipelineRow key={r.id} row={r} scale={scale} />
          ))}
        </ul>
      )}
      <p className="mt-5 text-xs text-slate-600">{t('outcome.foot')}</p>
    </Card>
  )
}

function PipelineRow({ row, scale }: { row: Row; scale: number }) {
  const phases = [...row.done, ...(row.done.length < 3 ? [row.current] : [])]
  const open = row.done.length < 3
  const phaseNow = Math.min(row.done.length, 2)
  return (
    <li className="grid grid-cols-[220px_1fr_150px] items-center gap-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar name={row.name} size="sm" />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-900">{row.name}</div>
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            {row.where} {row.eor && <Badge tone="brand">{t('card.eor')}</Badge>}
          </div>
        </div>
      </div>
      <div className="h-6 rounded-md bg-slate-100" role="img" aria-label={`${row.name}: ${phases.map((d, i) => `${t(PHASE_KEYS[i])} ${d}`).join(', ')}`}>
        <div className="flex h-6 overflow-hidden rounded-md" style={{ width: `${Math.max(1.5, (row.total / scale) * 100)}%` }}>
          {row.total === 0 && <span className="h-6 w-full" style={{ background: TONES[phaseNow].bg }} />}
          {phases.map((d, i) => {
            const underway = open && i === phases.length - 1
            return d > 0 ? (
              <span
                key={i}
                className={`flex items-center justify-center text-[11px] font-semibold ${underway ? 'rounded-r-md border border-dashed text-slate-900' : ''}`}
                style={{
                  width: `${(d / row.total) * 100}%`,
                  // The phase under way: a tint of its colour with a dashed edge, text in the page ink.
                  background: underway ? `color-mix(in srgb, ${TONES[i].bg} 35%, transparent)` : TONES[i].bg,
                  borderColor: underway ? TONES[i].bg : undefined,
                  color: underway ? undefined : TONES[i].text,
                }}
              >
                {d}
              </span>
            ) : null
          })}
        </div>
      </div>
      <div className="text-right text-sm">
        <div className="font-semibold text-slate-900">
          {open ? t('pipeline.day', { days: row.total, phase: t(PHASE_KEYS[phaseNow]) }) : t('pipeline.ready', { days: row.total })}
        </div>
        <div className="text-xs text-slate-600">{t('pipeline.starts', { date: formatShortDate(row.startDate) })}</div>
      </div>
    </li>
  )
}
