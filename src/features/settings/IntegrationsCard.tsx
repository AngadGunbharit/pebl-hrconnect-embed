import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { Badge, Card } from '../../components/ui'
import { formatShortDate, parseDate } from '../../lib/dates'
import { firstUndelivered, type SyncEvent } from '../sync/events'
import { relativeTime, RetryButton } from '../sync/SyncStatus'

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
          <h2 className="text-lg font-semibold text-slate-900">Integrations</h2>
          <p className="mt-1 text-sm text-slate-600">
            Global employment powered by Pebl. Hire status, onboarding and time off updates flow from Pebl into HRConnect.
          </p>
        </div>
        {stuck ? (
          <Badge tone="warning" icon="clock">
            Degraded
          </Badge>
        ) : (
          <Badge tone="success" icon="check">
            Healthy
          </Badge>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-4 rounded-theme bg-slate-50 p-4 text-sm">
        <div>
          <dt className="text-slate-600">Connection</dt>
          <dd className="font-medium text-slate-900">Pebl · Global employment</dd>
        </div>
        <div>
          <dt className="text-slate-600">Last sync</dt>
          <dd className="font-medium text-slate-900">{lastDelivered?.deliveredAt ? relativeTime(lastDelivered.deliveredAt, state.now) : 'No events yet'}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Waiting to deliver</dt>
          <dd className="font-medium text-slate-900">
            {events.filter((e) => e.status !== 'delivered').length} {stuck ? '· retrying automatically' : ''}
          </dd>
        </div>
      </dl>

      {stuck && (
        <p className="mt-4 flex items-start gap-2 rounded-theme bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-inset ring-amber-200">
          <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <span className="font-semibold">An update from Pebl hasn't reached HRConnect yet.</span> We'll retry automatically. Nothing is lost:
            updates are delivered in order, and repeating a retry is safe.
          </span>
        </p>
      )}

      <h3 className="mt-6 text-sm font-semibold text-slate-900">Recent events</h3>
      {recent.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">Nothing yet. Events appear here when Pebl updates a hire or time off.</p>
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
        <div className="text-slate-900">{e.label}</div>
        <div className="mt-0.5 text-xs text-slate-500">
          <code>{e.name}</code> · <code>{e.id}</code> · {when(e.at, now)}
          {e.attempts > 1 && ` · delivered on attempt ${e.attempts}`}
        </div>
      </div>
      {e.status === 'delivered' && (
        <Badge tone="success" icon="check">
          Delivered
        </Badge>
      )}
      {e.status === 'queued' && (
        <Badge tone="neutral" icon="clock">
          Queued behind earlier update
        </Badge>
      )}
      {e.status === 'failed' && (
        <>
          <Badge tone="warning" icon="alert">
            Not delivered yet
          </Badge>
          <RetryButton id={e.id} />
        </>
      )}
    </li>
  )
}

function when(at: string, now: string): string {
  const rel = relativeTime(at, now)
  const t = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(parseDate(at)).toLowerCase()
  return rel.includes('ago') || rel === 'just now' ? rel : `${formatShortDate(at)}, ${t}`
}
