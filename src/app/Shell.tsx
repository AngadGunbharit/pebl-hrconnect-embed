import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { HRConnectLogo } from '../components/Brand'
import { Icon, type IconName } from '../components/Icon'
import { Avatar } from '../components/ui'
import { company } from '../data/company'
import { waitingOn } from '../features/tracker/status'
import { formatClock } from '../lib/dates'
import { AlertsBell } from '../features/alerts/AlertList'
import { nativeHires } from '../data/hires'
import { useHrHire } from '../features/sync/SyncStatus'
import { headcountLine, useWorkforce } from '../features/people/workforce'
import { useStore } from './store'

const nav: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/people', label: 'People', icon: 'users' },
  { to: '/hiring', label: 'Hiring', icon: 'briefcase' },
  { to: '/time-off', label: 'Time off', icon: 'calendar' },
  { to: '/reports', label: 'Reports', icon: 'chart' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')

/** Breadcrumb label for the current route: the nav section it belongs to. */
function useSection(): string {
  const { pathname } = useLocation()
  if (pathname.startsWith('/quote') || pathname.startsWith('/hire')) return 'Hire internationally'
  const first = `/${pathname.split('/')[1] ?? ''}`
  return nav.find((n) => n.to === first)?.label ?? 'Home'
}

export function Shell() {
  const { state } = useStore()
  const { activeHeadcount, upcomingCount } = useWorkforce()
  const hire = useHrHire()
  const section = useSection()
  const { pathname } = useLocation()
  // Every hire that's Priya's move, entity or EOR: same count as Home's attention list.
  const needsYou =
    (hire && hire.status !== 'draft' && waitingOn(hire).owner === 'you' ? 1 : 0) + nativeHires.filter((h) => h.owner === 'you').length

  return (
    <div className="flex h-full">
      <aside className="on-dark flex w-64 shrink-0 flex-col bg-brand-900 text-white">
        <div className="flex h-16 items-center px-5">
          <HRConnectLogo inverted />
        </div>

        <div className="mx-3 mb-3 flex items-center gap-3 rounded-theme bg-white/[0.06] px-3 py-2.5 ring-1 ring-inset ring-white/10">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-300 text-xs font-bold text-amber-950" aria-hidden>
            {initials(company.name)}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold">{company.name}</div>
            <div className="truncate text-xs text-white/70">{headcountLine(activeHeadcount, upcomingCount)}</div>
          </div>
        </div>

        <nav aria-label="Main" className="flex-1 px-3 py-2">
          <ul className="space-y-0.5">
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `relative flex items-center gap-3 rounded-theme px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                      isActive ? 'bg-white/[0.12] text-white' : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-brand-200" aria-hidden />}
                      <Icon name={item.icon} className="h-5 w-5" />
                      {item.label}
                      {item.to === '/hiring' && needsYou > 0 && (
                        <span className="ml-auto rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                          {needsYou} for you
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {state.flags.eor_hiring && (
          <div className="mx-3 mb-4 rounded-theme bg-white/[0.06] p-3 text-xs text-white/75 ring-1 ring-inset ring-white/10">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Icon name="globe" className="h-4 w-4 text-brand-200" />
              Hire where you have no entity
            </div>
            <p className="mt-1">
              Global employment powered by <span className="font-semibold text-white">Pebl</span>
            </p>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* z-30: backdrop-blur makes the header a stacking context; keep it (and the alerts popover) above page content. */}
        <header className="relative z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-8 backdrop-blur">
          <div className="flex items-center gap-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">{company.name}</span>
              <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
              <span className="font-semibold text-slate-900">{section}</span>
            </nav>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600" aria-label="Demo clock">
              <Icon name="clock" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              {formatClock(state.now)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <AlertsBell />
            <span className="h-6 w-px bg-slate-200" aria-hidden />
            <div className="flex items-center gap-3">
              <Avatar name="Priya Shah" size="sm" tone="brand" />
              <div className="text-sm leading-tight">
                <div className="font-medium text-slate-900">Priya Shah</div>
                <div className="text-xs text-slate-500">Head of People · Admin</div>
              </div>
            </div>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div key={pathname} className="page-enter mx-auto max-w-6xl px-8 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
