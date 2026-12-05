import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { formatShortDate, parseDate } from '../../lib/dates'
import type { TimeOffRequest } from '../timeoff/requests'

/** "just now", "2 min ago", "3 h ago", or a date, against the demo clock. */
export function relativeTime(at: string, now: string): string {
  const mins = Math.round((parseDate(now).getTime() - parseDate(at).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  if (mins < 24 * 60) return `${Math.round(mins / 60)} h ago`
  return formatShortDate(at)
}

export function RequestSync({ request }: { request: TimeOffRequest }) {
  const { state } = useStore()
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-800">
      <Icon name="check" className="h-3.5 w-3.5" />
      Synced to Pebl payroll · {relativeTime(request.decidedAt ?? state.now, state.now)}
    </p>
  )
}
