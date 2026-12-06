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
import { useColorScheme } from './colorScheme'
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
  if (pathname.startsWith('/credits')) return 'Credits'
  const first = `/${pathname.split('/')[1] ?? ''}`
  return nav.find((n) => n.to === first)?.label ?? 'Home'
}

export function Shell() {
  const { state } = useStore()
  const { activeHeadcount, upcomingCount } = useWorkforce()
  const hire = useHrHire()
  const section = useSection()
  // Every hire that's Priya's move, entity or EOR: same count as Home's attention list.
  const needsYou =
    (hire && hire.status !== 'draft' && waitingOn(hire).owner === 'you' ? 1 : 0) + nativeHires.filter((h) => h.owner === 'you').length

  return (
    <div className="flex h-full">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50 text-slate-900">
        <div className="flex h-16 items-center px-5">
          <HRConnectLogo />
        </div>

        <div className="mx-3 mb-4 flex items-center gap-3 rounded-theme border border-slate-200 bg-surface px-3 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-xs font-semibold text-slate-50" aria-hidden>
            {initials(company.name)}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold">{company.name}</div>
            <div className="truncate text-xs text-slate-600">{headcountLine(activeHeadcount, upcomingCount)}</div>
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
                      isActive ? 'bg-surface text-slate-900 ring-1 ring-slate-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-brand-600" aria-hidden />}
                      <Icon name={item.icon} className={`h-5 w-5 ${isActive ? 'text-brand-700' : 'text-slate-500'}`} />
                      {item.label}
                      {item.to === '/hiring' && needsYou > 0 && (
                        <span className="ml-auto rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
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

        <div className="mx-6 mb-5 space-y-1 text-xs text-slate-600">
          {state.flags.eor_hiring && (
            <p>
              International hiring by <span className="font-semibold text-slate-900">Pebl</span>
            </p>
          )}
          <NavLink to="/credits" className="inline-block hover:text-slate-900 hover:underline">
            Credits
          </NavLink>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* z-30 keeps the header and its alerts popover above page content. */}
        <header className="relative z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-surface px-8">
          <div className="flex items-center gap-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">{company.name}</span>
              <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
              <span className="font-semibold text-slate-900">{section}</span>
            </nav>
            <span className="text-xs text-slate-600" aria-label="Demo clock">
              <Icon name="clock" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              {formatClock(state.now)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ColorSchemeToggle />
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
          <div className="mx-auto max-w-6xl px-8 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function ColorSchemeToggle() {
  const { scheme, toggle } = useColorScheme()
  const dark = scheme === 'dark'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900"
    >
      <Icon name={dark ? 'sun' : 'moon'} className="h-5 w-5" />
    </button>
  )
}
