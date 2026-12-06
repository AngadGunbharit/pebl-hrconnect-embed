import { useEffect, useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { Button } from '../../components/ui'
import { formatShortDate, parseDate } from '../../lib/dates'
import type { TimeOffRequest } from '../timeoff/requests'
import { confirmedHire, firstUndelivered, hireSyncState, requestSyncState, type SyncLineState } from './events'
import { t } from '../../i18n'

/** How long HRConnect waits before retrying a failed event on its own. */
export const AUTO_RETRY_MS = 8000

/** "just now", "2 min ago", "3 h ago", or a date, against the demo clock. */
export function relativeTime(at: string, now: string): string {
  const mins = Math.round((parseDate(now).getTime() - parseDate(at).getTime()) / 60000)
  if (mins < 1) return t('sync.justNow')
  if (mins < 60) return t('sync.minAgo', { n: mins })
  if (mins < 24 * 60) return t('sync.hAgo', { n: Math.round(mins / 60) })
  return formatShortDate(at)
}

/** The hire as HRConnect may show it: only what Pebl has delivered. */
export function useHrHire() {
  const { state } = useStore()
  return confirmedHire(state.hire, state.sync)
}

/** Retries failed events automatically, a few seconds after they fail. Mounted once, at the app root. */
export function SyncAgent() {
  const { state, dispatch } = useStore()
  const failedId = state.sync.events.find((e) => e.status === 'failed')?.id
  useEffect(() => {
    if (!failedId) return
    const timer = window.setTimeout(() => dispatch({ type: 'retrySync', id: failedId }), AUTO_RETRY_MS)
    return () => window.clearTimeout(timer)
  }, [failedId, dispatch])
  return null
}

export function SyncLine({ state: s, className = '' }: { state: SyncLineState; className?: string }) {
  const { state } = useStore()
  if (s.kind === 'none') return null
  if (s.kind === 'delayed')
    return (
      <p className={`flex items-center gap-1 text-xs font-medium text-amber-900 ${className}`} role="status">
        <Icon name="clock" className="h-3.5 w-3.5" />
        {t('sync.delayed')}
      </p>
    )
  return (
    <p className={`flex items-center gap-1 text-xs text-emerald-800 ${className}`}>
      <Icon name="check" className="h-3.5 w-3.5" />
      {t('sync.synced', { when: relativeTime(s.at, state.now) })}
    </p>
  )
}

export function HireSyncLine({ className = 'mt-1' }: { className?: string }) {
  const { state } = useStore()
  return <SyncLine state={hireSyncState(state.sync)} className={className} />
}

export function RequestSync({ request }: { request: TimeOffRequest }) {
  const { state } = useStore()
  return <SyncLine state={requestSyncState(state.sync, request.id)} className="mt-1.5" />
}

/** Retry now. Shows "Syncing…" for a moment so the retry is visible, then delivers. */
export function RetryButton({ id, variant = 'secondary' }: { id: string; variant?: 'primary' | 'secondary' }) {
  const { dispatch } = useStore()
  const [syncing, setSyncing] = useState(false)
  useEffect(() => {
    if (!syncing) return
    const timer = window.setTimeout(() => {
      dispatch({ type: 'retrySync', id })
      setSyncing(false)
    }, 700)
    return () => window.clearTimeout(timer)
  }, [syncing, id, dispatch])
  return (
    <Button variant={variant} icon="rotate" disabled={syncing} onClick={() => setSyncing(true)}>
      {syncing ? t('sync.syncing') : t('sync.retry')}
    </Button>
  )
}

/** The failed event holding up delivery, if any. */
export function useStuckEvent() {
  const { state } = useStore()
  const e = firstUndelivered(state.sync)
  return e?.status === 'failed' ? e : undefined
}
