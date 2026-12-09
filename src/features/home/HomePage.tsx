import { Link } from 'react-router-dom'
import { featureOn, type CountryCode } from '../../config/flags'
import { useStore } from '../../app/store'
import { dayPart, useLiveNow } from '../../app/liveClock'
import { AlertList, useAlerts } from '../alerts/AlertList'
import { PipelineCard } from './PipelineCard'
import { Icon } from '../../components/Icon'
import { Avatar, Badge, ButtonLink, Card } from '../../components/ui'
import { ceoMessage, entityWorkforce } from '../../data/company'
import { countries } from '../../data/countries'
import { nativeHires } from '../../data/hires'
import { candidate, findPerson } from '../../data/people'
import { formatLongDay, formatShortDate } from '../../lib/dates'
import { formatNumber } from '../../lib/money'
import { headcountLine, useWorkforce } from '../people/workforce'
import { firstUndelivered } from '../sync/events'
import { useHrHire } from '../sync/SyncStatus'
import { hasReached, hireName, startDateRisk, statusLabel, waitingOn, type Owner } from '../tracker/status'
import { t, tp, tr } from '../../i18n'

/** HRConnect's home. One workforce: domestic and international in the same view. Not a Pebl dashboard. */
export function HomePage() {
  const { state } = useStore()
  // The greeting follows the demo clock: Monday 9:04 am is a morning, an advanced afternoon is not.
  const liveNow = useLiveNow()
  const hire = useHrHire()
  const alerts = useAlerts()
  const { activeHeadcount, upcomingCount, activeHire, upcomingHire } = useWorkforce()

  // Countries with active people: the entity split, plus Portugal once Maria has started.
  const byCountry = [
    ...entityWorkforce().map((w) => ({ code: w.code, people: w.people, eor: false })),
    ...(activeHire ? [{ code: activeHire.country, people: 1, eor: true }] : []),
  ]
  const inPipeline = nativeHires.length + (hire && hire.status !== 'cancelled' && !hasReached(hire, 'active') && hire.status !== 'draft' ? 1 : 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[34px] font-semibold leading-tight text-slate-900">{t(`home.greeting.${dayPart(liveNow)}`, { name: 'Priya' })}</h1>
        <p className="mt-2 text-[15px] text-slate-600">{t('home.today', { date: formatLongDay(liveNow) })}</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <HiringRequestCard />
        {featureOn(state, 'eor_hiring') ? <ExpandCard /> : <div />}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[17px] font-semibold text-slate-900">{t('home.attention')}</h2>
            <Link to="/hiring" className="text-xs font-medium text-brand-700 hover:underline">
              {tp('home.inProgress', inPipeline)}
            </Link>
          </div>
          <AttentionList />
        </Card>
        <Card className="p-6">
          <h2 className="text-[17px] font-semibold text-slate-900">{t('home.workforce')}</h2>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight text-slate-900">{formatNumber(activeHeadcount)}</span>
            <span className="text-sm text-slate-600">{t('home.activeEmployees')}</span>
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {upcomingCount ? headcountLine(activeHeadcount, upcomingCount) : t('home.inCountries', { n: byCountry.length, list: byCountry.map((c) => countries[c.code].name).join(', ') })}
          </p>
          <WorkforceBars rows={byCountry} />
          {upcomingHire && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              {t('home.upcomingIn', { country: countries[upcomingHire.country].name, date: formatShortDate(upcomingHire.startDate) })}
            </p>
          )}
          <Link to="/reports" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
            {t('home.openReport')}
          </Link>
        </Card>
      </div>

      <PipelineCard />

      {alerts.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[17px] font-semibold text-slate-900">
              <Icon name="lightbulb" className="h-4 w-4" /> {t('alert.adviceTitle')}
            </div>
            <span className="text-xs text-slate-500">{t('alert.fromConsultant')}</span>
          </div>
          <AlertList alerts={alerts} />
        </Card>
      )}
    </div>
  )
}

/**
 * The CEO's ask arrives as a hiring request: an action item with whose move it is, not a chat.
 * Start hire opens Add employee with the request's details and Portugal already chosen.
 */
function HiringRequestCard() {
  const hire = useHrHire()
  const ceo = findPerson(ceoMessage.fromId)!
  const manager = findPerson(candidate.managerId)!
  const started = !!hire && hire.status !== 'cancelled'
  const rows: [string, string][] = [
    [t('home.reqCandidate'), `${candidate.firstName} ${candidate.lastName}`],
    [t('home.reqRole'), candidate.title],
    [t('home.reqLocation'), `${candidate.city}, ${countries[candidate.country].name}`],
    [t('home.reqStart'), formatShortDate(candidate.startDate)],
    [t('home.reqManager'), manager.name],
  ]
  return (
    <Card className="col-span-2 p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold text-slate-900">
          <Icon name="briefcase" className="h-4 w-4" /> {t('home.request')}
        </h2>
        {started ? (
          <Badge tone="success" icon="check">
            {t('home.hireStarted')}
          </Badge>
        ) : (
          <Badge tone="warning" icon="flag">
            {t('timeoff.waitingOnYou')}
          </Badge>
        )}
      </div>
      <div className="mt-4 flex gap-4">
        <Avatar name={ceo.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-slate-900">{t('home.requestFrom', { name: ceo.name, title: ceo.title })}</span>
            <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-slate-500">
              <Icon name="mail" className="h-3.5 w-3.5" /> {t('home.requestVia', { time: ceoMessage.time })}
            </span>
          </div>
          <p className="mt-1 text-[15px] text-slate-700">“{ceoMessage.text}”</p>
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-100 pt-4 text-sm">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="mt-0.5 whitespace-nowrap font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5">
            {started ? (
              <ButtonLink to={hire.status === 'draft' ? '/hire/approval' : '/hiring?hire=current'} variant="secondary" iconRight="arrowRight">
                {t('home.openHire')}
              </ButtonLink>
            ) : (
              <ButtonLink to={`/people/new?country=${candidate.country}&from=request`} icon="plus">
                {t('home.startHire')}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}

function ExpandCard() {
  return (
    <section className="on-dark flex flex-col justify-between rounded-theme bg-brand-800 p-6 text-white">
      <div>
        <h2 className="text-[15px] font-semibold">{t('home.expand')}</h2>
        <p className="mt-3 text-[15px] font-medium">{t('home.expandBody')}</p>
        <p className="mt-1 text-sm text-white/85">{t('home.expandSub')}</p>
      </div>
      <div className="mt-5">
        <Link
          to="/people/new"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-[#ffffff] px-4 py-2 text-sm font-semibold text-[#0a4d4b] transition-[background-color,transform] duration-150 hover:bg-[#effaf9] active:translate-y-px"
        >
          <Icon name="globe" className="h-4 w-4" />
          {t('nav.hireInternationally')}
        </Link>
        <p className="mt-3 text-xs text-white/85">
          {tr('home.poweredBy', { pebl: <span className="font-semibold text-white">Pebl</span> })}
        </p>
      </div>
    </section>
  )
}

function WorkforceBars({ rows }: { rows: { code: CountryCode; people: number; eor: boolean }[] }) {
  const max = Math.max(...rows.map((r) => r.people))
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.code}>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-800">
              {countries[r.code].name}
              {r.eor && <Badge tone="brand">{t('card.eor')}</Badge>}
            </span>
            <span className="text-slate-900">
              {tp('people.count', r.people, { count: formatNumber(r.people) })}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-slate-100" aria-hidden>
            <div className="h-2 rounded-full bg-brand-700" style={{ width: `${Math.max(2, (r.people / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

// ── Needs your attention: entity and EOR items in one list, each with whose move it is ──

interface AttentionItem {
  id: string
  name: string
  where: string
  tag: React.ReactNode
  what: string
  owner: Owner
  ownerText: string
  to: string
}

const ownerTone: Record<Owner, 'warning' | 'info' | 'neutral' | 'success'> = { you: 'warning', pebl: 'info', employee: 'neutral', none: 'success' }

function useAttentionItems(): AttentionItem[] {
  const { state } = useStore()
  const hire = useHrHire()
  const items: AttentionItem[] = []

  if (hire && hire.status !== 'cancelled' && hire.status !== 'active') {
    const w = waitingOn(hire)
    const risk = startDateRisk(hire, state.now)
    items.push({
      id: 'eor-hire',
      name: hireName(hire),
      where: countries[hire.country].name,
      tag: <Badge tone="brand">{t('card.eor')}</Badge>,
      what: t('home.what', { status: statusLabel(hire.status, hire.firstName), date: formatShortDate(hire.startDate) }) + (risk.atRisk ? t('home.atRisk') : ''),
      owner: w.owner,
      ownerText: w.text,
      to: hire.status === 'draft' ? '/hire/approval' : '/hiring?hire=current',
    })
  }

  for (const h of nativeHires) {
    items.push({
      id: h.id,
      name: h.name,
      where: countries[h.country].name,
      tag: <Badge>{t('card.entityShort', { country: h.country })}</Badge>,
      what: t('home.what', { status: h.status, date: formatShortDate(h.startDate) }),
      owner: h.owner,
      ownerText: h.waiting,
      to: `/hiring?hire=${h.id}`,
    })
  }

  if (featureOn(state, 'time_off_sync')) {
    for (const r of state.timeOffRequests.filter((x) => x.status === 'pending' && x.channel === 'hrconnect')) {
      const approver = findPerson(r.approverId)
      items.push({
        id: r.id,
        name: hire ? hireName(hire) : t('sync.employee'),
        where: hire ? countries[hire.country].name : '',
        tag: <Badge tone="brand">{t('card.eor')}</Badge>,
        what: t('home.daysRequested', { days: tp('common.days', r.days), from: formatShortDate(r.from), to: formatShortDate(r.to) }),
        owner: 'employee',
        ownerText: t('home.waitApprove', { name: approver?.name.split(' ')[0] ?? t('home.manager') }),
        to: '/time-off',
      })
    }
  }

  if (firstUndelivered(state.sync)) {
    items.push({
      id: 'sync',
      name: t('home.syncName'),
      where: t('home.integration'),
      tag: <Badge tone="warning">{t('home.delayed')}</Badge>,
      what: t('home.syncWhat'),
      owner: 'pebl',
      ownerText: t('home.syncOwner'),
      to: '/settings',
    })
  }

  // Your moves first.
  return items.sort((a, b) => Number(b.owner === 'you') - Number(a.owner === 'you'))
}

function AttentionList() {
  const items = useAttentionItems()
  if (items.length === 0) return <p className="mt-4 text-sm text-slate-600">{t('alert.nothing')}</p>
  return (
    <ul className="mt-2 divide-y divide-slate-100">
      {items.map((i) => (
        <li key={i.id}>
          <Link to={i.to} className="group -mx-2 flex cursor-pointer items-center gap-3 rounded-theme px-2 py-3 transition-colors duration-150 hover:bg-slate-50">
            <Avatar name={i.name} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-900 group-hover:text-brand-800">{i.name}</span>
                <span className="text-slate-500">· {i.where}</span>
                {i.tag}
              </div>
              <div className="truncate text-sm text-slate-600">{i.what}</div>
            </div>
            <Badge tone={ownerTone[i.owner]} icon={i.owner === 'you' ? 'flag' : 'clock'}>
              {i.ownerText}
            </Badge>
            <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
