import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../components/Icon'
import { SpecialistButton } from '../../components/pebl'
import { formatDate, formatShortDate } from '../../lib/dates'
import type { Feasibility, FeasibilityTier } from './feasibility'
import { t } from '../../i18n'

const STYLE: Record<FeasibilityTier, { box: string; icon: IconName; pill: string }> = {
  eligible: { box: 'border-emerald-200 bg-emerald-50', icon: 'check', pill: 'bg-emerald-700 text-slate-50' },
  conditions: { box: 'border-amber-200 bg-amber-50', icon: 'alert', pill: 'bg-amber-700 text-slate-50' },
  // Blue, not red: a specialist review is a route, not a refusal.
  specialist: { box: 'border-sky-200 bg-sky-50', icon: 'headset', pill: 'bg-sky-700 text-slate-50' },
}

/** "Mon, Mar 1, 2027", or "Mar 29 to Apr 26" for a range. */
export function formatEarliest(e: Feasibility['earliest']): string {
  return e.to ? t('feas.range', { from: formatShortDate(e.from), to: formatShortDate(e.to) }) : formatDate(e.from)
}

export function FeasibilityCard({ f, children, showSpecialist = true }: { f: Feasibility; children?: ReactNode; showSpecialist?: boolean }) {
  const s = STYLE[f.tier]
  return (
    <section className={`rounded-theme border p-5 ${s.box}`} aria-label={t('feas.aria', { label: f.label })}>
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.pill}`}>
          <Icon name={s.icon} className="h-3.5 w-3.5" />
          {f.label}
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-900">{f.summary}</p>

      {f.reviewReasons.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm text-slate-800">
          {f.reviewReasons.map((r) => (
            <li key={r} className="flex gap-2">
              <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              {r}
            </li>
          ))}
        </ul>
      )}

      {f.conditions.length > 0 && (
        <ul className="mt-3 space-y-3 text-sm">
          {f.conditions.map((c) => (
            <li key={c.issue} className="flex gap-2">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <span className="text-slate-900">{c.issue}</span>
                <span className="mt-0.5 block text-slate-700">
                  <span className="font-semibold">{t('feas.fix')}</span> {c.fix}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {children}

      {f.tier === 'specialist' && showSpecialist && (
        <div className="mt-3">
          <SpecialistButton label={t('feas.talk')} variant="secondary" />
        </div>
      )}
      <p className="mt-3 text-xs text-slate-600">{t('feas.footnote')}</p>
    </section>
  )
}
