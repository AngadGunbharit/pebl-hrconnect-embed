import { featureOn } from '../../config/flags'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { FutureTag, PoweredByPebl } from '../../components/ui'
import { Avatar, Badge, ButtonLink, Card, EstimateTag } from '../../components/ui'
import { CUSTOMERS } from '../../data/customers'
import { countries } from '../../data/countries'
import { findPerson, specialist, type Person } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'
import { statusLabel } from '../tracker/status'
import { entitlement, leaveTypeLabel, legalFloor } from '../timeoff/requests'
import { HireSyncLine, RequestSync } from '../sync/SyncStatus'
import { useWorkforce } from './workforce'
import { t, tp } from '../../i18n'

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
        <p className="text-slate-700">{t('profile.notFound')}</p>
        <ButtonLink to="/people" variant="secondary" className="mt-4">
          {t('profile.backToPeople')}
        </ButtonLink>
      </Card>
    )
  }

  const isEor = person.employment === 'eor'
  // The configuration thesis in one line: the Time off tab exists for EOR employees only when the flag is on.
  const showTimeOff = !isEor || featureOn(state, 'time_off_sync')
  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: t('profile.tab.overview') },
    { id: 'job', label: t('profile.tab.job') },
    { id: 'documents', label: t('profile.tab.documents') },
    ...(showTimeOff ? [{ id: 'timeoff' as Tab, label: t('nav.timeOff') }] : []),
  ]
  const activeTab = tabs.some((tb) => tb.id === tab) ? tab : 'overview'
  const manager = findPerson(person.managerId)

  return (
    <>
      <Link to="/people" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> {t('nav.people')}
      </Link>
      <Card className="p-6">
        <div className="flex items-center gap-5">
          <Avatar name={person.name} size="lg" />
          <div className="flex-1">
            <h1 className="text-[34px] font-semibold leading-tight text-slate-900">{person.name}</h1>
            <p className="text-slate-600">
              {person.title} · {person.department}
              {manager && t('card.reportsTo', { name: manager.name })}
            </p>
            <div className="mt-2 flex gap-2">
              {isEor ? <Badge tone="brand">{t('card.eor')}</Badge> : <Badge>{t('card.entity', { country: person.country })}</Badge>}
              <Badge>
                {person.city}, {countries[person.country].name}
              </Badge>
              {isEor && hire && hire.status !== 'active' && <Badge tone="info">{statusLabel(hire.status, hire.firstName)}</Badge>}
            </div>
            {isEor && <HireSyncLine className="mt-2" />}
          </div>
        </div>

        <div role="tablist" aria-label={t('profile.tabs')} className="mt-6 flex gap-1 border-b border-slate-200">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              role="tab"
              type="button"
              aria-selected={activeTab === tb.id}
              onClick={() => setTab(tb.id)}
              className={`-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                activeTab === tb.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tb.label}
              {tb.id === 'timeoff' && isEor && (
                <span className="ml-2 rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-800">{t('common.new')}</span>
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
        <Row label={t('profile.workEmail')} value={person.email} />
        <Row label={t('hire.startDate')} value={formatDate(person.startDate)} />
        <Row label={t('profile.eor')} value={isEor ? t('profile.eorPebl') : t('profile.eorEntity', { country: person.country })} />
        <Row label={t('hire.manager')} value={findPerson(person.managerId)?.name ?? t('common.none')} />
      </dl>
      {isEor && (
        <div className="space-y-3">
          <div className="rounded-theme border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">{t('profile.specialistIn', { country: countries[person.country].name })}</div>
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
          <div className="rounded-theme border border-dashed border-slate-300 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900">{t('profile.learningTitle')}</div>
              <FutureTag />
            </div>
            <p className="mt-1 text-sm text-slate-600">{t('profile.learningBody', { system: t(CUSTOMERS[state.customerId].learning) })}</p>
          </div>
          {!featureOn(state, 'time_off_sync') && (
            <p className="flex items-start gap-2 rounded-theme bg-slate-50 p-3 text-xs text-slate-600">
              <Icon name="info" className="h-4 w-4 shrink-0" />
              {t('profile.timeOffByPebl', { name: person.name.split(' ')[0] })}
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
      <Row label={t('hire.jobTitle')} value={person.title} />
      <Row label={t('hire.department')} value={person.department} />
      {isEor && hire ? (
        <>
          <Row
            label={t('hire.salary')}
            value={
              <>
                {formatMoney(hire.salary, countries[hire.country].currency)} <EstimateTag className="ml-1" />
              </>
            }
          />
          <Row label={t('profile.paidIn')} value={t('profile.instalmentsYear', { n: countries[hire.country].instalments })} />
          <Row
            label={t('profile.totalCost')}
            value={
              <>
                {formatMoney(estimateCost(hire.country, hire.salary, { includePopularBenefit: hire.includePopularBenefit }).annualTotal, countries[hire.country].currency)}{' '}
                <EstimateTag className="ml-1" />
              </>
            }
          />
          <Row label={t('profile.probation')} value={tp('common.days', Number(hire.terms.probationDays))} />
        </>
      ) : (
        <Row label={t('profile.pay')} value={t('profile.payManaged')} />
      )}
    </dl>
  )
}

function Documents({ person }: { person: Person }) {
  const docs =
    person.employment === 'eor'
      ? [t('doc.contractPt'), t('doc.welcome'), t('doc.nif')]
      : [t('doc.offer'), t('doc.agreement'), t('doc.tax')]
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
          {t('profile.synced', { name: person.name.split(' ')[0], country: countries[person.country].name })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="text-sm text-slate-600">{t('profile.balance')}</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{tp('common.days', person.timeOff.balanceDays)}</div>
          <div className="text-xs text-slate-500">
            {ent && hire
              ? t('profile.ofDays', {
                  days: ent.days,
                  source: ent.source === 'policy' ? t('hire.fromPolicy') : t('profile.legalMin'),
                  country: countries[hire.country].name,
                  floor: legalFloor(hire),
                })
              : t('profile.remaining')}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-600">{t('profile.booked')}</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {tp('common.days', person.timeOff.booked.reduce((s, b) => s + b.days, 0))}
          </div>
          <div className="text-xs text-slate-500">{t('profile.upcomingApproved')}</div>
        </Card>
      </div>
      {pending.map((r) => (
        <div key={r.id} className="flex items-center justify-between rounded-theme border border-amber-200 bg-amber-50 p-4 text-sm">
          <span className="text-slate-800">
            {leaveTypeLabel(r.type)} · {t('profile.range', { from: formatDate(r.from), to: formatDate(r.to) })} · {tp('common.days', r.days)}
          </span>
          <Badge tone="warning" icon="clock">
            {t('profile.pending', { name: findPerson(r.approverId)?.name ?? '' })}
          </Badge>
        </div>
      ))}
      <ul className="divide-y divide-slate-100 rounded-theme border border-slate-200 text-sm">
        {person.timeOff.booked.length === 0 && <li className="p-4 text-slate-600">{t('profile.noUpcoming')}</li>}
        {person.timeOff.booked.map((b) => (
          <li key={b.from} className="flex items-center justify-between p-4">
            <span className="text-slate-800">
              {leaveTypeLabel(b.type)} · {t('profile.range', { from: formatDate(b.from), to: formatDate(b.to) })}
              {b.requestId && <SyncForRequest id={b.requestId} />}
            </span>
            <Badge tone="success" icon="check">
              {t('profile.approvedDays', { days: tp('common.days', b.days) })}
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
