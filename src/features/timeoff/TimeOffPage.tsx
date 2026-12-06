import { featureOn } from '../../config/flags'
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, Button, Card, PageHeader } from '../../components/ui'
import { findPerson } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { useWorkforce } from '../people/workforce'
import { RequestSync } from '../sync/SyncStatus'
import { t, tp, tr } from '../../i18n'
import { leaveTypeLabel } from './requests'
import { SIGNED_IN_ID } from './team'

const range = (from: string, to: string) => (from === to ? formatDate(from) : t('profile.range', { from: formatDate(from), to: formatDate(to) }))

export function TimeOffPage() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const { people } = useWorkforce()
  const sync = featureOn(state, 'time_off_sync')
  // EOR employees show here only when Time off sync is on. Same list, same approvals.
  const visible = people.filter((p) => p.employment === 'entity' || sync)
  const hiddenEor = people.some((p) => p.employment === 'eor') && !sync
  const teamPending = state.teamRequests.filter((r) => r.status === 'pending')
  // Entity leave approved in HRConnect joins the same list as everything else.
  const teamApproved = state.teamRequests
    .filter((r) => r.status === 'approved')
    .map((r) => ({ person: findPerson(r.personId)!, from: r.from, to: r.to, days: r.days, type: r.type as string, requestId: undefined as string | undefined }))
  const rows = [...visible.flatMap((p) => p.timeOff.booked.map((b) => ({ person: p, ...b }))), ...teamApproved].sort((a, b) => a.from.localeCompare(b.from))
  const pending = sync ? state.timeOffRequests.filter((r) => r.status === 'pending' && r.channel === 'hrconnect') : []

  return (
    <>
      <PageHeader title={t('nav.timeOff')} subtitle={t('timeoff.subtitle')} />
      {hiddenEor && (
        <p className="mb-4 rounded-theme bg-slate-100 px-4 py-3 text-sm text-slate-700">
          {tr('timeoff.hidden', {
            link: (
              <Link to="/settings" className="font-medium text-brand-700 hover:underline">
                {t('timeoff.turnOn')}
              </Link>
            ),
          })}
        </p>
      )}

      {(teamPending.length > 0 || pending.length > 0) && (
        <section className="mb-6">
          <h2 className="mb-3 text-[17px] font-semibold text-slate-900">{t('timeoff.pending')}</h2>
          <Card>
            <ul className="divide-y divide-slate-100">
              {teamPending.map((r) => {
                const person = findPerson(r.personId)!
                const approver = findPerson(r.approverId)!
                const yours = r.approverId === SIGNED_IN_ID
                const first = person.name.split(' ')[0]
                return (
                  <li key={r.id} className={`flex items-center gap-4 px-5 py-4 ${yours ? 'bg-amber-50/60' : ''}`}>
                    <Avatar name={person.name} size="sm" />
                    <div className="flex-1">
                      <div className="font-medium text-slate-900">{person.name}</div>
                      <div className="text-sm text-slate-600">
                        {leaveTypeLabel(r.type)} · {range(r.from, r.to)} · {tp('to.workingDaysCount', r.days)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {t('timeoff.requestedOn', { date: formatDate(r.requestedAt.slice(0, 10)) })} ·{' '}
                        {yours ? t('timeoff.mineNote', { name: first }) : t('timeoff.othersNote', { approver: approver.name, name: first })}
                      </div>
                    </div>
                    {yours ? (
                      <>
                        <Badge tone="warning" icon="flag">
                          {t('timeoff.waitingOnYou')}
                        </Badge>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            dispatch({ type: 'decideTeamTimeOff', id: r.id, approve: false })
                            toast(t('timeoff.teamDeclined', { name: first }), 'info')
                          }}
                        >
                          {t('timeoff.decline')}
                        </Button>
                        <Button
                          onClick={() => {
                            dispatch({ type: 'decideTeamTimeOff', id: r.id, approve: true })
                            toast(t('timeoff.teamApproved', { name: first }))
                          }}
                        >
                          {t('timeoff.approve')}
                        </Button>
                      </>
                    ) : (
                      <Badge tone="neutral" icon="clock">
                        {t('to.waitingOn', { name: approver.name.split(' ')[0] })}
                      </Badge>
                    )}
                  </li>
                )
              })}
              {pending.map((r) => {
                const person = people.find((p) => p.id === r.personId)
                const approver = findPerson(r.approverId)!
                return (
                  <li key={r.id} className="flex items-center gap-4 px-5 py-4">
                    <Avatar name={person?.name ?? ''} size="sm" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 font-medium text-slate-900">
                        {person?.name} <Badge tone="brand">{t('card.eor')}</Badge>
                      </div>
                      <div className="text-sm text-slate-600">
                        {leaveTypeLabel(r.type)} · {t('profile.range', { from: formatDate(r.from), to: formatDate(r.to) })} · {tp('to.workingDaysCount', r.days)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {t('timeoff.approverNote', { approver: approver.name, name: person?.name.split(' ')[0] ?? '' })}
                      </div>
                    </div>
                    <Badge tone="warning" icon="clock">
                      {t('to.waitingOn', { name: approver.name.split(' ')[0] })}
                    </Badge>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        dispatch({ type: 'decideTimeOff', id: r.id, approve: false })
                        toast(t('timeoff.declined'), 'info')
                      }}
                    >
                      {t('timeoff.decline')}
                    </Button>
                    <Button
                      onClick={() => {
                        dispatch({ type: 'decideTimeOff', id: r.id, approve: true })
                        toast(t('timeoff.approvedToast', { name: person?.name.split(' ')[0] ?? '' }))
                      }}
                    >
                      {t('timeoff.approveAs', { name: approver.name.split(' ')[0] })}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </Card>
        </section>
      )}

      <h2 className="mb-3 text-[17px] font-semibold text-slate-900">{t('timeoff.approved')}</h2>
      <Card>
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={`${r.person.id}-${r.from}`} className="flex items-center gap-4 px-5 py-4">
              <Avatar name={r.person.name} size="sm" />
              <div className="flex-1">
                <div className="font-medium text-slate-900">{r.person.name}</div>
                <div className="text-sm text-slate-600">
                  {leaveTypeLabel(r.type)} · {t('profile.range', { from: formatDate(r.from), to: formatDate(r.to) })}
                </div>
                {r.requestId && <RequestSyncById id={r.requestId} />}
              </div>
              {r.person.employment === 'eor' && <Badge tone="brand">{t('card.eor')}</Badge>}
              <PayrollBadge requestId={r.requestId} days={r.days} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

function RequestSyncById({ id }: { id: string }) {
  const { state } = useStore()
  const r = state.timeOffRequests.find((x) => x.id === id)
  return r && r.channel === 'hrconnect' ? <RequestSync request={r} /> : null
}

/** Manager approval and Pebl's payroll confirmation are two steps, shown as two states. */
function PayrollBadge({ requestId, days }: { requestId?: string; days: number }) {
  const { state } = useStore()
  const r = requestId ? state.timeOffRequests.find((x) => x.id === requestId) : undefined
  if (r && !r.payrollConfirmedAt) {
    return (
      <Badge tone="info" icon="clock">
        {t('timeoff.awaitingPayroll', { days: tp('common.days', days) })}
      </Badge>
    )
  }
  return (
    <Badge tone="success" icon="check">
      {r ? t('timeoff.confirmedDays', { days: tp('common.days', days) }) : t('profile.approvedDays', { days: tp('common.days', days) })}
    </Badge>
  )
}
