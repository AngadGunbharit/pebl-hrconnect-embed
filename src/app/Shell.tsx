import { NavLink, Outlet } from 'react-router-dom'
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

export function Shell() {
  const { state } = useStore()
  const { activeHeadcount, upcomingCount } = useWorkforce()
  const hire = useHrHire()
  // Every hire that's Priya's move, entity or EOR: same count as Home's attention list.
  const needsYou =
    (hire && hire.status !== 'draft' && waitingOn(hire).owner === 'you' ? 1 : 0) + nativeHires.filter((h) => h.owner === 'you').length

  return (
    <div className="flex h-full">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white" aria-hidden>
            H
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">HRConnect</span>
        </div>
        <nav aria-label="Main" className="flex-1 px-3 py-2">
          <ul className="space-y-1">
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-theme px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                      isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon name={item.icon} className="h-5 w-5" />
                  {item.label}
                  {item.to === '/hiring' && needsYou > 0 && (
                    <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      {needsYou} for you
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
          <div className="font-medium text-slate-600">{company.name}</div>
          <div>{headcountLine(activeHeadcount, upcomingCount)}</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8">
          <div className="flex items-center gap-3">
            <span className="text-base font-semibold text-slate-900">{company.name}</span>
            <span className="text-sm text-slate-500" aria-label="Demo clock">
              <Icon name="clock" className="mr-1 inline h-4 w-4 align-[-3px]" />
              {formatClock(state.now)}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <AlertsBell />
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
