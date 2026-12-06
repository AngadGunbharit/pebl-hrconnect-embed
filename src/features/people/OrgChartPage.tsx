import { Link, NavLink } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Avatar, Badge, Card, PageHeader } from '../../components/ui'
import { company } from '../../data/company'
import type { Person } from '../../data/people'
import { formatShortDate } from '../../lib/dates'
import { SIGNED_IN_ID } from '../timeoff/team'
import { useWorkforce } from './workforce'
import { t, tp } from '../../i18n'

/** Directory and Org chart: two views of the same people. */
export function PeopleNav() {
  const links = [
    { to: '/people', label: t('nav.directory') },
    { to: '/people/org', label: t('nav.orgChart') },
  ]
  return (
    <nav aria-label={t('nav.people')} className="mb-6 flex gap-1 border-b border-slate-200">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end
          className={({ isActive }) =>
            `-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors duration-150 ${
              isActive ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900'
            }`
          }
        >
          {l.label}
        </NavLink>
      ))}
    </nav>
  )
}

/**
 * The org chart, from the signed-in user's seat: her manager and team first, then the whole tree.
 * An EOR hire sits under her manager like anyone else, tagged, not set apart.
 */
export function OrgChartPage() {
  const { state } = useStore()
  const { people, upcoming } = useWorkforce()
  const upcomingIds = new Set(upcoming.map((p) => p.id))
  const reportsOf = (id: string) => people.filter((p) => p.managerId === id)
  const root = people.find((p) => !p.managerId)!
  const me = people.find((p) => p.id === SIGNED_IN_ID)!
  const myManager = people.find((p) => p.id === me.managerId)
  const myTeam = reportsOf(me.id)
  const today = state.now.slice(0, 10)

  const node = (p: Person, stacked = false) => (
    <OrgNode key={p.id} person={p} you={p.id === me.id} joins={upcomingIds.has(p.id) && p.startDate > today ? p.startDate : undefined} stacked={stacked} />
  )
  const treeNode = (p: Person) => node(p, true)

  return (
    <>
      <PageHeader title={t('nav.people')} subtitle={t('org.subtitle', { company: company.name })} />
      <PeopleNav />

      {/* Her seat first: who she reports to, and who reports to her. */}
      <Card className="mb-8 grid grid-cols-[1fr_1.2fr_1.6fr] divide-x divide-slate-200">
        <Seat label={t('org.yourManager')}>{myManager && node(myManager)}</Seat>
        <Seat label={t('org.you')}>
          {node(me)}
          <p className="mt-2 text-xs text-slate-600">
            {t('org.summary', { manager: myManager?.name ?? '', reports: tp('org.reports', myTeam.length) })}
          </p>
        </Seat>
        <Seat label={t('org.yourTeam')}>
          <div className="flex flex-wrap gap-2">{myTeam.map((p) => <div key={p.id} className="w-60">{node(p)}</div>)}</div>
        </Seat>
      </Card>

      <h2 className="mb-4 text-[17px] font-semibold text-slate-900">{company.name}</h2>
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[900px]">
          <div className="mx-auto w-44">{treeNode(root)}</div>
          <div className="mx-auto h-5 w-px bg-slate-300" aria-hidden />
          <div className="relative">
          {/* The bar that joins the department heads, from the first column's centre to the last's. */}
          <span className="absolute top-0 h-px bg-slate-300" style={{ left: `calc(100% / ${reportsOf(root.id).length * 2})`, right: `calc(100% / ${reportsOf(root.id).length * 2})` }} aria-hidden />
          <ul className="grid grid-flow-col auto-cols-fr gap-2">
            {reportsOf(root.id).map((head) => (
              <li key={head.id}>
                <div className="mx-auto h-5 w-px bg-slate-300" aria-hidden />
                {treeNode(head)}
                <Branch people={reportsOf(head.id)} reportsOf={reportsOf} render={treeNode} />
              </li>
            ))}
          </ul>
          </div>
        </div>
      </div>
    </>
  )
}

function Seat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="p-5">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      {children}
    </div>
  )
}

/** Reports under a node, indented with a guide line, any depth. */
function Branch({ people, reportsOf, render }: { people: Person[]; reportsOf: (id: string) => Person[]; render: (p: Person) => React.ReactNode }) {
  if (people.length === 0) return null
  return (
    <ul className="ml-3 mt-2 space-y-2 border-l border-slate-300 pl-2">
      {people.map((p) => (
        <li key={p.id} className="relative">
          <span className="absolute -left-2 top-8 h-px w-2 bg-slate-300" aria-hidden />
          {render(p)}
          <Branch people={reportsOf(p.id)} reportsOf={reportsOf} render={render} />
        </li>
      ))}
    </ul>
  )
}

/** One person. Row layout in the summary; stacked (photo above the name) in the tree, where columns are narrow. */
function OrgNode({ person, you, joins, stacked }: { person: Person; you: boolean; joins?: string; stacked: boolean }) {
  return (
    <Link
      to={`/people/${person.id}`}
      aria-current={you ? 'true' : undefined}
      className={`group block cursor-pointer rounded-theme border bg-surface p-3 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-slate-400 motion-reduce:hover:translate-y-0 ${
        you ? 'border-brand-600 ring-2 ring-brand-600/20' : 'border-slate-200'
      }`}
    >
      <div className={stacked ? 'flex flex-col items-center gap-1.5 text-center' : 'flex items-center gap-2.5'}>
        <Avatar name={person.name} size={stacked ? 'md' : 'sm'} />
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-semibold leading-snug text-slate-900 group-hover:text-brand-800 ${stacked ? '' : 'truncate'}`}>{person.name}</div>
          <div className={`text-xs leading-snug text-slate-600 ${stacked ? '' : 'truncate'}`}>{person.title}</div>
        </div>
      </div>
      {(you || person.employment === 'eor' || joins) && (
        <div className={`mt-2 flex flex-wrap gap-1 ${stacked ? 'justify-center' : ''}`}>
          {you && <Badge tone="brand">{t('org.you')}</Badge>}
          {person.employment === 'eor' && <Badge tone="brand">{t('card.eor')}</Badge>}
          {joins && <Badge tone="info">{t('org.joins', { date: formatShortDate(joins) })}</Badge>}
        </div>
      )}
    </Link>
  )
}
