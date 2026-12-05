import { useStore } from '../../app/store'
import { AlertList, useAlerts } from '../alerts/AlertList'
import { Icon } from '../../components/Icon'
import { Avatar, Badge, ButtonLink, Card } from '../../components/ui'
import { ceoMessage } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { headcountLine, useWorkforce } from '../people/workforce'
import { useHrHire } from '../sync/SyncStatus'
import { hasReached, hireName, startDateRisk, statusLabel, waitingOn } from '../tracker/status'

export function HomePage() {
  const { state } = useStore()
  const ceo = findPerson(ceoMessage.fromId)!
  const hire = useHrHire()
  const alerts = useAlerts()
  const { activeHeadcount, upcomingCount } = useWorkforce()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Good morning, Priya</h1>
        <p className="mt-1 text-sm text-slate-600">Here's what needs you today.</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Icon name="message" className="h-4 w-4" /> Messages
          </div>
          <div className="mt-4 flex gap-4">
            <Avatar name={ceo.name} />
            <div className="flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-semibold text-slate-900">{ceo.name}</span>
                <span className="text-xs text-slate-500">{ceo.title}</span>
                <span className="ml-auto text-xs text-slate-500">{ceoMessage.time}</span>
              </div>
              <p className="mt-1 rounded-theme rounded-tl-none bg-slate-100 px-4 py-3 text-[15px] text-slate-900">
                {ceoMessage.text}
              </p>
              {!hire && (
                <div className="mt-4">
                  <ButtonLink to="/people/new" icon="plus">
                    Add employee
                  </ButtonLink>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Company</div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Headcount</dt>
              <dd className="font-semibold text-slate-900">{headcountLine(activeHeadcount, upcomingCount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Entities</dt>
              <dd className="font-semibold text-slate-900">United States, United Kingdom</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Open hires</dt>
              <dd className="font-semibold text-slate-900">{hire && !hasReached(hire, 'active') && hire.status !== 'cancelled' ? 3 : 2}</dd>
            </div>
          </dl>
        </Card>
      </div>

      {hire && hire.status !== 'cancelled' && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={hireName(hire)} tone="brand" />
              <div>
                <div className="font-semibold text-slate-900">
                  {hireName(hire)} · {hire.title}
                </div>
                <div className="text-sm text-slate-600">
                  {hire.city}, {countries[hire.country].name} · Starts {formatDate(hire.startDate)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {hire.status !== 'active' && <Badge tone="brand">{statusLabel(hire.status, hire.firstName)}</Badge>}
              <StatusOwner />
              <ButtonLink to={hire.status === 'draft' ? '/hire/approval' : '/hiring?hire=current'} variant="secondary" iconRight="arrowRight">
                Open
              </ButtonLink>
            </div>
          </div>
        </Card>
      )}
      {alerts.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Icon name="sparkle" className="h-4 w-4" /> Advice for you
            </div>
            <span className="text-xs text-slate-500">From your Pebl consultant</span>
          </div>
          <AlertList alerts={alerts} />
        </Card>
      )}
    </div>
  )

  function StatusOwner() {
    if (!hire) return null
    const w = waitingOn(hire)
    const risk = startDateRisk(hire, state.now)
    return (
      <>
        {w.owner !== 'none' && <span className="text-sm text-slate-700">{w.text}</span>}
        <Badge tone={risk.atRisk ? 'warning' : 'success'} icon={risk.atRisk ? 'alert' : 'check'}>
          {risk.label}
        </Badge>
      </>
    )
  }
}
