import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon, type IconName } from '../../components/Icon'
import { EstimateTag, FutureTag } from '../../components/ui'
import { computeAlerts, type Alert } from './alerts'
import { t } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

const toneStyle: Record<Alert['tone'], { icon: IconName; color: string; label: MessageKey }> = {
  danger: { icon: 'alert', color: 'text-red-700', label: 'alert.urgent' },
  warning: { icon: 'flag', color: 'text-amber-700', label: 'alert.needsYou' },
  info: { icon: 'lightbulb', color: 'text-brand-700', label: 'alert.tip' },
}

export function useAlerts(): Alert[] {
  return computeAlerts(useStore().state)
}

export function AlertList({ alerts, onNavigate }: { alerts: Alert[]; onNavigate?: () => void }) {
  return (
    <ul className="divide-y divide-slate-100">
      {alerts.map((a) => {
        const tone = toneStyle[a.tone]
        return (
          <li key={a.id} className="flex gap-3 py-3">
            <Icon name={tone.icon} className={`mt-0.5 h-5 w-5 shrink-0 ${tone.color}`} label={t(tone.label)} />
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold text-slate-900">
                {a.title} {a.kind === 'insight' && <FutureTag />}
              </div>
              <p className="mt-0.5 text-slate-700">
                {a.detail} {a.hasMoney && <EstimateTag />}
              </p>
              {a.action && (
                <Link to={a.action.to} onClick={onNavigate} className="mt-1.5 inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                  {a.action.label} <Icon name="arrowRight" className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Bell in the top bar. Count badge plus a text label, so color isn't the only signal. */
export function AlertsBell() {
  const alerts = useAlerts()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t('alert.bellLabel', { n: alerts.length })}
        className="relative cursor-pointer rounded-md p-2 text-slate-500 hover:bg-slate-100"
      >
        <Icon name="bell" />
        {alerts.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-700 px-1 text-xs font-semibold text-slate-50">
            {alerts.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-30 w-[420px] rounded-theme border border-slate-200 bg-surface p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-slate-900">{t('alert.adviceTitle')}</div>
            <span className="text-xs text-slate-500">{t('alert.fromConsultant')}</span>
          </div>
          {alerts.length === 0 ? (
            <p className="py-4 text-sm text-slate-600">{t('alert.nothing')}</p>
          ) : (
            <AlertList alerts={alerts} onNavigate={() => setOpen(false)} />
          )}
        </div>
      )}
    </div>
  )
}
