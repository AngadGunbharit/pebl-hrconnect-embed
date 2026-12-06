/**
 * Customer outcome: business days from "candidate selected" to "ready to start".
 * Illustrative targets, not measurements. The hire in progress is drawn on the same scale.
 */
import { Card } from '../../components/ui'
import { DEMO_START } from '../../data/company'
import { countWorkingDays } from '../timeoff/requests'
import { useHrHire } from '../sync/SyncStatus'
import { hireName, type Hire, type HireStatus } from '../tracker/status'
import { useStore } from '../../app/store'
import { t } from '../../i18n'

type Phases = [accepted: number, contract: number, ready: number]

const SCENARIOS: { id: 'today' | 'mvp' | 'tuned'; phases: Phases }[] = [
  { id: 'today', phases: [10, 4, 10] },
  { id: 'mvp', phases: [7, 3, 6] },
  { id: 'tuned', phases: [2, 3, 6] },
]
const SCALE = 24
const TONES = ['bg-brand-800', 'bg-brand-500', 'bg-brand-200']
const PHASE_KEYS = ['outcome.accepted', 'outcome.contract', 'outcome.ready'] as const

/** Business days between two moments, not counting the first day. */
const bizDays = (from: string, to: string) => Math.max(0, countWorkingDays(from.slice(0, 10), to.slice(0, 10)) - 1)

/** Each phase ends when the hire first reaches a status: contract ready, signed, then employment ready (onboarding). */
const PHASE_ENDS: HireStatus[] = ['contract_ready', 'signed', 'onboarding']

function hirePhases(h: Hire, now: string): { done: number[]; current: number; total: number } {
  const reachedAt = (s: HireStatus) => h.history.find((x) => x.status === s)?.at
  const done: number[] = []
  let from = DEMO_START
  for (const s of PHASE_ENDS) {
    const at = reachedAt(s)
    if (!at) break
    done.push(bizDays(from, at))
    from = at
  }
  const current = done.length < 3 && h.status !== 'cancelled' ? bizDays(from, now) : 0
  return { done, current, total: done.reduce((a, b) => a + b, 0) + current }
}

export function OutcomeCard() {
  const { state } = useStore()
  const hire = useHrHire()
  const inProgress = hire && hire.status !== 'cancelled'
  const mine = inProgress ? hirePhases(hire, state.now) : null
  const phaseNow = mine ? Math.min(mine.done.length, 2) : 0

  return (
    <Card className="p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[17px] font-semibold text-slate-900">{t('outcome.title')}</h2>
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">{t('outcome.illustrative')}</span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600" aria-label={t('outcome.legend')}>
        {PHASE_KEYS.map((k, i) => (
          <li key={k} className="flex items-center gap-1.5">
            <span aria-hidden className={`h-2.5 w-2.5 rounded-sm ${TONES[i]}`} /> {t(k)}
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-3">
        {SCENARIOS.map((s) => (
          <Row key={s.id} label={t(`outcome.${s.id}`)} total={s.phases.reduce((a, b) => a + b, 0)} phases={s.phases} />
        ))}
        {mine && hire && (
          <Row
            label={t('outcome.thisHire', { name: hireName(hire) })}
            total={mine.total}
            phases={[...mine.done, mine.current]}
            open={mine.done.length < 3}
            note={
              mine.done.length >= 3
                ? t('outcome.readyIn', { days: mine.total })
                : t('outcome.now', { days: mine.total, phase: t(PHASE_KEYS[phaseNow]) })
            }
          />
        )}
      </dl>
      <p className="mt-4 text-xs text-slate-600">{t('outcome.foot')}</p>
    </Card>
  )
}

function Row({ label, total, phases, open = false, note }: { label: string; total: number; phases: number[]; open?: boolean; note?: string }) {
  return (
    <div className="grid grid-cols-[170px_1fr_170px] items-center gap-3">
      <dt className="truncate text-sm text-slate-700" title={label}>
        {label}
      </dt>
      <dd className="relative h-6 rounded-md bg-slate-100">
        <div className="flex h-6 overflow-hidden rounded-md" style={{ width: total ? `${Math.min(100, (total / SCALE) * 100)}%` : '4px' }}>
          {total === 0 && <span className="h-6 w-1 bg-brand-800" />}
          {phases.map((d, i) =>
            d > 0 ? (
              <span
                key={i}
                className={`flex items-center justify-center text-[11px] font-semibold ${TONES[i]} ${i === 0 ? 'text-white' : i === 1 ? 'text-white' : 'text-brand-900'} ${
                  open && i === phases.length - 1 ? 'opacity-60' : ''
                }`}
                style={{ width: `${(d / total) * 100}%` }}
              >
                {d}
              </span>
            ) : null,
          )}
        </div>
      </dd>
      <dd className="text-right text-sm">
        <span className="font-semibold text-slate-900">{t('outcome.days', { days: total })}</span>
        {note && <div className="text-xs text-slate-600">{note}</div>}
      </dd>
    </div>
  )
}

