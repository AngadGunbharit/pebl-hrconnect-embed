import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { Badge, Card } from '../../components/ui'
import { formatShortDate, formatTime, parseDate } from '../../lib/dates'
import { eventLabel, firstUndelivered, type SyncEvent } from '../sync/events'
import { relativeTime, RetryButton } from '../sync/SyncStatus'
import { t } from '../../i18n'

/**
 * Settings → Integrations: the HRConnect ↔ Pebl connection, in plain language.
 * Failures are visible and owned; Priya never sees an error code.
 */
export function IntegrationsCard() {
  const { state } = useStore()
  const { events } = state.sync
  const stuck = firstUndelivered(state.sync)
  const lastDelivered = [...events].reverse().find((e) => e.deliveredAt)
  const recent = [...events].reverse().slice(0, 10)

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t('int.title')}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {t('int.body')}
          </p>
        </div>
        {stuck ? (
          <Badge tone="warning" icon="clock">
            {t('int.degraded')}
          </Badge>
        ) : (
          <Badge tone="success" icon="check">
            {t('int.healthy')}
          </Badge>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-4 rounded-theme bg-slate-50 p-4 text-sm">
        <div>
          <dt className="text-slate-600">{t('int.connection')}</dt>
          <dd className="font-medium text-slate-900">{t('int.connectionValue')}</dd>
        </div>
        <div>
          <dt className="text-slate-600">{t('int.lastSync')}</dt>
          <dd className="font-medium text-slate-900">{lastDelivered?.deliveredAt ? relativeTime(lastDelivered.deliveredAt, state.now) : t('int.noEvents')}</dd>
        </div>
        <div>
          <dt className="text-slate-600">{t('int.waiting')}</dt>
          <dd className="font-medium text-slate-900">
            {events.filter((e) => e.status !== 'delivered').length} {stuck ? t('int.retrying') : ''}
          </dd>
        </div>
      </dl>

      {stuck && (
        <p className="mt-4 flex items-start gap-2 rounded-theme bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-inset ring-amber-200">
          <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <span className="font-semibold">{t('int.stuckTitle')}</span> {t('int.stuckBody')}
          </span>
        </p>
      )}

      <h3 className="mt-6 text-sm font-semibold text-slate-900">{t('int.recent')}</h3>
      {recent.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">{t('int.nothingYet')}</p>
      ) : (
        <ol className="mt-2 divide-y divide-slate-100 rounded-theme border border-slate-200">
          {recent.map((e) => (
            <EventRow key={e.id} e={e} now={state.now} />
          ))}
        </ol>
      )}
    </Card>
  )
}

function EventRow({ e, now }: { e: SyncEvent; now: string }) {
  return (
    <li className="flex items-center gap-4 px-4 py-3 text-sm">
      <div className="min-w-0 flex-1">
        <div className="text-slate-900">{eventLabel(e)}</div>
        <div className="mt-0.5 text-xs text-slate-500">
          <code>{e.name}</code> · <code>{e.id}</code> · {when(e.at, now)}
          {e.attempts > 1 && t('int.attempt', { n: e.attempts })}
        </div>
      </div>
      {e.status === 'delivered' && (
        <Badge tone="success" icon="check">
          {t('int.delivered')}
        </Badge>
      )}
      {e.status === 'queued' && (
        <Badge tone="neutral" icon="clock">
          {t('int.queued')}
        </Badge>
      )}
      {e.status === 'failed' && (
        <>
          <Badge tone="warning" icon="alert">
            {t('int.notDelivered')}
          </Badge>
          <RetryButton id={e.id} />
        </>
      )}
    </li>
  )
}

/** Relative within a day ("2 min ago"), otherwise date and time. */
function when(at: string, now: string): string {
  const withinDay = parseDate(now).getTime() - parseDate(at).getTime() < 24 * 60 * 60 * 1000
  return withinDay ? relativeTime(at, now) : `${formatShortDate(at)}, ${formatTime(at)}`
}
