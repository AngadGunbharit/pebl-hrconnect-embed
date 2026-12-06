import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PoweredByPebl } from '../../components/ui'
import { Avatar, Badge, ButtonLink, Card, EstimateTag } from '../../components/ui'
import { countries } from '../../data/countries'
import { findPerson, specialist, type Person } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'
import { statusLabel } from '../tracker/status'
import { entitlement, legalFloor } from '../timeoff/requests'
import { HireSyncLine, RequestSync } from '../sync/SyncStatus'
import { useWorkforce } from './workforce'

type Tab = 'overview' | 'job' | 'documents' | 'timeoff'

export function ProfilePage() {
  const { id } = useParams()
  const { state } = useStore()
  const { people, hire } = useWorkforce()
  const person = people.find((p) => p.id === id)
  const [tab, setTab] = useState<Tab>('overview')

  if (!person) {
    return (
      <Card className="p-8 text-center">
        <p className="text-slate-700">This person isn't in the directory yet.</p>
        <ButtonLink to="/people" variant="secondary" className="mt-4">
          Back to People
        </ButtonLink>
      </Card>
    )
  }

  const isEor = person.employment === 'eor'
  // The configuration thesis in one line: the Time off tab exists for EOR employees only when the flag is on.
  const showTimeOff = !isEor || state.flags.time_off_sync
  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'job', label: 'Job & pay' },
    { id: 'documents', label: 'Documents' },
    ...(showTimeOff ? [{ id: 'timeoff' as Tab, label: 'Time off' }] : []),
  ]
  const activeTab = tabs.some((t) => t.id === tab) ? tab : 'overview'
  const manager = findPerson(person.managerId)

  return (
    <>
      <Link to="/people" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> People
      </Link>
      <Card className="p-6">
        <div className="flex items-center gap-5">
          <Avatar name={person.name} size="lg" />
          <div className="flex-1">
            <h1 className="text-[34px] font-semibold leading-tight text-slate-900">{person.name}</h1>
            <p className="text-slate-600">
              {person.title} · {person.department}
              {manager && ` · Reports to ${manager.name}`}
            </p>
            <div className="mt-2 flex gap-2">
              {isEor ? <Badge tone="brand">EOR · Pebl</Badge> : <Badge>Employee · {person.country} entity</Badge>}
              <Badge>
                {person.city}, {countries[person.country].name}
              </Badge>
              {isEor && hire && hire.status !== 'active' && <Badge tone="info">{statusLabel(hire.status, hire.firstName)}</Badge>}
            </div>
            {isEor && <HireSyncLine className="mt-2" />}
          </div>
        </div>

        <div role="tablist" aria-label="Profile sections" className="mt-6 flex gap-1 border-b border-slate-200">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={activeTab === t.id}
              onClick={() => setTab(t.id)}
              className={`-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                activeTab === t.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
              {t.id === 'timeoff' && isEor && (
                <span className="ml-2 rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-800">New</span>
              )}
            </button>
          ))}
        </div>

        <div className="pt-6" role="tabpanel">
          {activeTab === 'overview' && <Overview person={person} />}
          {activeTab === 'job' && <JobAndPay person={person} />}
          {activeTab === 'documents' && <Documents person={person} />}
          {activeTab === 'timeoff' && <TimeOff person={person} />}
        </div>
      </Card>
    </>
  )
}

function Overview({ person }: { person: Person }) {
  const { state } = useStore()
  const isEor = person.employment === 'eor'
  return (
    <div className="grid grid-cols-2 gap-6">
      <dl className="space-y-3 text-sm">
        <Row label="Work email" value={person.email} />
        <Row label="Start date" value={formatDate(person.startDate)} />
        <Row label="Employer of record" value={isEor ? `Pebl, on behalf of Northwind Labs` : `Northwind Labs (${person.country} entity)`} />
        <Row label="Manager" value={findPerson(person.managerId)?.name ?? 'None'} />
      </dl>
      {isEor && (
        <div className="space-y-3">
          <div className="rounded-theme border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">HR specialist in {countries[person.country].name}</div>
              <PoweredByPebl />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={specialist.name} size="sm" tone="brand" />
              <div className="text-sm">
                <div className="font-medium text-slate-900">{specialist.name}</div>
                <div className="text-slate-600">{specialist.responseTime}</div>
              </div>
            </div>
          </div>
          {!state.flags.time_off_sync && (
            <p className="flex items-start gap-2 rounded-theme bg-slate-50 p-3 text-xs text-slate-600">
              <Icon name="info" className="h-4 w-4 shrink-0" />
              Time off for {person.name.split(' ')[0]} is managed by Pebl. An admin can turn on Time off sync in Settings to
              manage it here, like everyone else's.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function JobAndPay({ person }: { person: Person }) {
  const { state } = useStore()
  const hire = state.hire
  const isEor = person.employment === 'eor' && hire
  return (
    <dl className="max-w-xl space-y-3 text-sm">
      <Row label="Job title" value={person.title} />
      <Row label="Department" value={person.department} />
      {isEor && hire ? (
        <>
          <Row
            label="Annual base salary"
            value={
              <>
                {formatMoney(hire.salary, countries[hire.country].currency)} <EstimateTag className="ml-1" />
              </>
            }
          />
          <Row label="Paid in" value={`${countries[hire.country].instalments} instalments a year`} />
          <Row
            label="Total annual cost"
            value={
              <>
                {formatMoney(estimateCost(hire.country, hire.salary, { includePopularBenefit: hire.includePopularBenefit }).annualTotal, countries[hire.country].currency)}{' '}
                <EstimateTag className="ml-1" />
              </>
            }
          />
          <Row label="Probation" value={`${hire.terms.probationDays} days`} />
        </>
      ) : (
        <Row label="Pay" value="Managed in HRConnect Payroll" />
      )}
    </dl>
  )
}

function Documents({ person }: { person: Person }) {
  const docs =
    person.employment === 'eor'
      ? ['Employment contract (Portuguese and English)', 'Pebl welcome pack', 'Tax registration (NIF)']
      : ['Offer letter', 'Employment agreement', 'Tax form']
  return (
    <ul className="max-w-xl divide-y divide-slate-100 text-sm">
      {docs.map((d) => (
        <li key={d} className="flex items-center gap-3 py-3">
          <Icon name="file" className="h-4 w-4 text-slate-500" />
          <span className="text-slate-800">{d}</span>
        </li>
      ))}
    </ul>
  )
}

function TimeOff({ person }: { person: Person }) {
  const { state } = useStore()
  const isEor = person.employment === 'eor'
  const hire = isEor ? state.hire : null
  const ent = hire ? entitlement(hire) : null
  const pending = state.timeOffRequests.filter((r) => r.personId === person.id && r.status === 'pending')
  return (
    <div className="max-w-2xl space-y-4">
      {isEor && (
        <div className="flex items-center gap-2 rounded-theme bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <Icon name="check" className="h-4 w-4" />
          Synced with {person.name.split(' ')[0]}'s payroll in {countries[person.country].name}. Approvals follow your usual time off
          policy.
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="text-sm text-slate-600">Balance</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{person.timeOff.balanceDays} days</div>
          <div className="text-xs text-slate-500">
            {ent && hire
              ? `Of ${ent.days} working days a year · ${ent.source === 'policy' ? 'From your company policy' : 'Legal minimum'} (Portugal minimum: ${legalFloor(hire)})`
              : 'Paid annual leave remaining this year'}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-600">Booked</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {person.timeOff.booked.reduce((s, b) => s + b.days, 0)} days
          </div>
          <div className="text-xs text-slate-500">Upcoming, approved</div>
        </Card>
      </div>
      {pending.map((r) => (
        <div key={r.id} className="flex items-center justify-between rounded-theme border border-amber-200 bg-amber-50 p-4 text-sm">
          <span className="text-slate-800">
            {r.type} · {formatDate(r.from)} to {formatDate(r.to)} · {r.days} days
          </span>
          <Badge tone="warning" icon="clock">
            Pending · {findPerson(r.approverId)?.name}
          </Badge>
        </div>
      ))}
      <ul className="divide-y divide-slate-100 rounded-theme border border-slate-200 text-sm">
        {person.timeOff.booked.length === 0 && <li className="p-4 text-slate-600">No upcoming time off.</li>}
        {person.timeOff.booked.map((b) => (
          <li key={b.from} className="flex items-center justify-between p-4">
            <span className="text-slate-800">
              {b.type} · {formatDate(b.from)} to {formatDate(b.to)}
              {b.requestId && <SyncForRequest id={b.requestId} />}
            </span>
            <Badge tone="success" icon="check">
              Approved · {b.days} days
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <dt className="w-44 shrink-0 text-slate-600">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  )
}

function SyncForRequest({ id }: { id: string }) {
  const { state } = useStore()
  const r = state.timeOffRequests.find((x) => x.id === id)
  return r && r.channel === 'hrconnect' ? <RequestSync request={r} /> : null
}
