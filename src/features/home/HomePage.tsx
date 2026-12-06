import { Link } from 'react-router-dom'
import type { CountryCode } from '../../config/flags'
import { useStore } from '../../app/store'
import { AlertList, useAlerts } from '../alerts/AlertList'
import { Icon, type IconName } from '../../components/Icon'
import { Avatar, Badge, ButtonLink, Card } from '../../components/ui'
import { ceoMessage, entityWorkforce } from '../../data/company'
import { countries } from '../../data/countries'
import { nativeHires } from '../../data/hires'
import { findPerson } from '../../data/people'
import { formatShortDate } from '../../lib/dates'
import { formatNumber } from '../../lib/money'
import { headcountLine, useWorkforce } from '../people/workforce'
import { firstUndelivered } from '../sync/events'
import { useHrHire } from '../sync/SyncStatus'
import { hasReached, hireName, startDateRisk, statusLabel, waitingOn, type Owner } from '../tracker/status'

/** HRConnect's home. One workforce: domestic and international in the same view. Not a Pebl dashboard. */
export function HomePage() {
  const { state } = useStore()
  const ceo = findPerson(ceoMessage.fromId)!
  const hire = useHrHire()
  const alerts = useAlerts()
  const { activeHeadcount, upcomingCount, activeHire, upcomingHire } = useWorkforce()

  // Countries with active people: the entity split, plus Portugal once Maria has started.
  const byCountry = [
    ...entityWorkforce.map((w) => ({ code: w.code, people: w.people, eor: false })),
    ...(activeHire ? [{ code: activeHire.country, people: 1, eor: true }] : []),
  ]
  const inPipeline = nativeHires.length + (hire && hire.status !== 'cancelled' && !hasReached(hire, 'active') && hire.status !== 'draft' ? 1 : 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Good morning, Priya</h1>
        <p className="mt-1 text-sm text-slate-600">Here's what needs you today.</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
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
              <p className="mt-1 rounded-theme rounded-tl-none bg-slate-100 px-4 py-3 text-[15px] text-slate-900">{ceoMessage.text}</p>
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
        {state.flags.eor_hiring ? <ExpandCard /> : <div />}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Kpi
          icon="users"
          label="Active employees"
          value={formatNumber(activeHeadcount)}
          note={upcomingCount ? headcountLine(activeHeadcount, upcomingCount) : `Across ${byCountry.length} countries`}
        />
        <Kpi icon="globe" label="Countries" value={String(byCountry.length)} note={byCountry.map((c) => countries[c.code].name).join(', ')} />
        <Kpi
          icon="briefcase"
          label="Upcoming hires"
          value={String(inPipeline)}
          note={upcomingHire ? `${upcomingHire.firstName} starts ${formatShortDate(upcomingHire.startDate)} · ${inPipeline - 1} more in progress` : 'Offers out and in progress'}
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <h2 className="text-[15px] font-semibold text-slate-900">Needs your attention</h2>
          <AttentionList />
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-900">Workforce by country</h2>
          </div>
          <WorkforceBars rows={byCountry} />
          {upcomingHire && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
              <Icon name="calendar" className="h-3.5 w-3.5" />
              +1 upcoming in {countries[upcomingHire.country].name}, starts {formatShortDate(upcomingHire.startDate)}
            </p>
          )}
          <Link to="/reports" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
            Open headcount report
          </Link>
        </Card>
      </div>

      {alerts.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              <Icon name="sparkle" className="h-4 w-4" /> Advice for you
            </div>
            <span className="text-xs text-slate-500">From your Pebl consultant</span>
          </div>
          <AlertList alerts={alerts} />
        </Card>
      )}
    </div>
  )
}

function Kpi({ label, value, note, icon }: { label: string; value: string; note: string; icon: IconName }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-slate-600">{label}</div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden>
          <Icon name={icon} className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
      <div className="mt-1 truncate text-xs text-slate-500">{note}</div>
    </Card>
  )
}

function ExpandCard() {
  return (
    <section className="on-dark relative flex flex-col justify-between overflow-hidden rounded-theme bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white shadow-sm">
      {/* Decorative globe lines */}
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 text-white/10" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="100" cy="100" r="90" />
          <ellipse cx="100" cy="100" rx="40" ry="90" />
          <ellipse cx="100" cy="100" rx="90" ry="35" />
          <path d="M10 100h180M100 10v180" />
        </g>
      </svg>
      <div className="relative">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <Icon name="globe" className="h-4 w-4 text-brand-200" /> Expand your workforce
        </div>
        <p className="mt-3 text-[15px] font-medium">Hire in countries where you don't have an entity.</p>
        <p className="mt-1 text-sm text-white/80">See cost, timing and what local law requires in seconds.</p>
      </div>
      <div className="relative mt-5">
        <Link
          to="/people/new"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-theme bg-white px-4 py-2 text-sm font-semibold text-brand-800 shadow-sm transition-colors duration-150 hover:bg-brand-50"
        >
          <Icon name="globe" className="h-4 w-4" />
          Hire internationally
        </Link>
        <p className="mt-3 text-xs text-white/75">
          Global employment powered by <span className="font-semibold text-white">Pebl</span>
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
              {r.eor && <Badge tone="brand">EOR · Pebl</Badge>}
            </span>
            <span className="tabular-nums text-slate-900">
              {formatNumber(r.people)} {r.people === 1 ? 'person' : 'people'}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-slate-100" aria-hidden>
            <div className="h-2 rounded-full bg-gradient-to-r from-brand-500 to-brand-700" style={{ width: `${Math.max(2, (r.people / max) * 100)}%` }} />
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
      tag: <Badge tone="brand">EOR · Pebl</Badge>,
      what: `${statusLabel(hire.status, hire.firstName)} · Target start ${formatShortDate(hire.startDate)}${risk.atRisk ? ' · at risk' : ''}`,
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
      tag: <Badge>{h.country} entity</Badge>,
      what: `${h.status} · Target start ${formatShortDate(h.startDate)}`,
      owner: h.owner,
      ownerText: h.waiting,
      to: `/hiring?hire=${h.id}`,
    })
  }

  if (state.flags.time_off_sync) {
    for (const r of state.timeOffRequests.filter((x) => x.status === 'pending' && x.channel === 'hrconnect')) {
      const approver = findPerson(r.approverId)
      items.push({
        id: r.id,
        name: hire ? hireName(hire) : 'Employee',
        where: hire ? countries[hire.country].name : '',
        tag: <Badge tone="brand">EOR · Pebl</Badge>,
        what: `${r.days} days off requested · ${formatShortDate(r.from)} to ${formatShortDate(r.to)}`,
        owner: 'employee',
        ownerText: `Waiting on ${approver?.name.split(' ')[0] ?? 'manager'}: approve`,
        to: '/time-off',
      })
    }
  }

  if (firstUndelivered(state.sync)) {
    items.push({
      id: 'sync',
      name: 'Pebl sync',
      where: 'Integration',
      tag: <Badge tone="warning">Delayed</Badge>,
      what: "An update hasn't reached HRConnect yet. Nothing is lost.",
      owner: 'pebl',
      ownerText: 'Waiting on Pebl: retrying',
      to: '/settings',
    })
  }

  // Your moves first.
  return items.sort((a, b) => Number(b.owner === 'you') - Number(a.owner === 'you'))
}

function AttentionList() {
  const items = useAttentionItems()
  if (items.length === 0) return <p className="mt-4 text-sm text-slate-600">Nothing needs you right now.</p>
  return (
    <ul className="mt-2 divide-y divide-slate-100">
      {items.map((i) => (
        <li key={i.id}>
          <Link to={i.to} className="group -mx-2 flex cursor-pointer items-center gap-3 rounded-theme px-2 py-3 hover:bg-slate-50">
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
