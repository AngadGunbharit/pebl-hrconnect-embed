import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Avatar, Badge, Card, PageHeader } from '../../components/ui'
import { formatDate } from '../../lib/dates'
import { useWorkforce } from '../people/workforce'

export function TimeOffPage() {
  const { state } = useStore()
  const { people } = useWorkforce()
  // EOR employees show here only when Time off sync is on. Same list, same approvals.
  const visible = people.filter((p) => p.employment === 'entity' || state.flags.time_off_sync)
  const rows = visible.flatMap((p) => p.timeOff.booked.map((b) => ({ person: p, ...b }))).sort((a, b) => a.from.localeCompare(b.from))
  const hiddenEor = people.some((p) => p.employment === 'eor') && !state.flags.time_off_sync

  return (
    <>
      <PageHeader title="Time off" subtitle="Upcoming time off across the company." />
      {hiddenEor && (
        <p className="mb-4 rounded-theme bg-slate-100 px-4 py-3 text-sm text-slate-700">
          Time off for international employees is managed by Pebl.{' '}
          <Link to="/settings" className="font-medium text-brand-700 hover:underline">
            Turn on Time off sync
          </Link>{' '}
          to see it here.
        </p>
      )}
      <Card>
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={`${r.person.id}-${r.from}`} className="flex items-center gap-4 px-5 py-4">
              <Avatar name={r.person.name} size="sm" />
              <div className="flex-1">
                <div className="font-medium text-slate-900">{r.person.name}</div>
                <div className="text-sm text-slate-600">
                  {r.type} · {formatDate(r.from)} to {formatDate(r.to)}
                </div>
              </div>
              {r.person.employment === 'eor' && <Badge tone="brand">EOR · Pebl</Badge>}
              <Badge tone="success" icon="check">
                Approved · {r.days} {r.days === 1 ? 'day' : 'days'}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
