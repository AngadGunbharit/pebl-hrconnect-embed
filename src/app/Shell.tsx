import { featureOn } from '../config/flags'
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
import { LOCALES, t, tr, useLocale, type Locale } from '../i18n'
import type { MessageKey } from '../i18n/en'
import { findPerson } from '../data/people'
import { mine } from '../features/timeoff/team'

const nav: { to: string; label: MessageKey; icon: IconName }[] = [
  { to: '/', label: 'nav.home', icon: 'home' },
  { to: '/people', label: 'nav.people', icon: 'users' },
  { to: '/hiring', label: 'nav.hiring', icon: 'briefcase' },
  { to: '/time-off', label: 'nav.timeOff', icon: 'calendar' },
  { to: '/reports', label: 'nav.reports', icon: 'chart' },
  { to: '/settings', label: 'nav.settings', icon: 'settings' },
]

/** "Harbor & Pine Outfitters" → "HP": first letters of the first two words. */
const initials = (name: string) =>
  name
    .split(' ')
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join('')

/** Breadcrumb label for the current route: the nav section it belongs to. */
function useSection(): string {
  const { pathname } = useLocation()
  if (pathname.startsWith('/quote') || pathname.startsWith('/hire')) return t('nav.hireInternationally')
  if (pathname.startsWith('/credits')) return t('nav.credits')
  const first = `/${pathname.split('/')[1] ?? ''}`
  return t(nav.find((n) => n.to === first)?.label ?? 'nav.home')
}

export function Shell() {
  const { state } = useStore()
  const { activeHeadcount, upcomingCount } = useWorkforce()
  const hire = useHrHire()
  const section = useSection()
  // Every hire that's Priya's move, entity or EOR: same count as Home's attention list.
  const needsYou =
    (hire && hire.status !== 'draft' && waitingOn(hire).owner === 'you' ? 1 : 0) + nativeHires.filter((h) => h.owner === 'you').length

  const leaveForYou = mine(state.teamRequests).length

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

        <nav aria-label={t('nav.main')} className="flex-1 px-3 py-2">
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
                      {t(item.label)}
                      {item.to === '/time-off' && leaveForYou > 0 && (
                        <span className="ml-auto rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
                          {t('nav.forYou', { n: leaveForYou })}
                        </span>
                      )}
                      {item.to === '/hiring' && needsYou > 0 && (
                        <span className="ml-auto rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
                          {t('nav.forYou', { n: needsYou })}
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
          {featureOn(state, 'eor_hiring') && (
            <p>
              {tr('shell.internationalBy', { pebl: <span className="font-semibold text-slate-900">Pebl</span> })}
            </p>
          )}
          <NavLink to="/credits" className="inline-block hover:text-slate-900 hover:underline">
            {t('nav.credits')}
          </NavLink>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* z-30 keeps the header and its alerts popover above page content. */}
        <header className="relative z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-surface px-8">
          <div className="flex items-center gap-4">
            <nav aria-label={t('nav.breadcrumb')} className="flex items-center gap-2 text-sm">
              <span className="text-slate-500">{company.name}</span>
              <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
              <span className="font-semibold text-slate-900">{section}</span>
            </nav>
            <span className="text-xs text-slate-600" aria-label={t('shell.demoClock')}>
              <Icon name="clock" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              {formatClock(state.now)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <LanguagePicker />
            <ColorSchemeToggle />
            <AlertsBell />
            <span className="h-6 w-px bg-slate-200" aria-hidden />
            {/* The signed-in user: opens her place in the org chart. */}
            <NavLink to="/people/org" title={t('nav.orgChart')} className="-mx-2 flex items-center gap-3 rounded-theme px-2 py-1 transition-colors duration-150 hover:bg-slate-100">
              <Avatar name="Priya Shah" size="sm" tone="brand" />
              <div className="text-sm leading-tight">
                <div className="font-medium text-slate-900">Priya Shah</div>
                <div className="text-xs text-slate-500">{findPerson('priya-shah')?.title} · {t('shell.admin')}</div>
              </div>
            </NavLink>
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
      aria-label={t('shell.darkMode')}
      title={dark ? t('shell.toLight') : t('shell.toDark')}
      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900"
    >
      <Icon name={dark ? 'sun' : 'moon'} className="h-5 w-5" />
    </button>
  )
}

/** The language of the whole app: labels, dates, numbers, money and country names. */
function LanguagePicker() {
  const { locale, setLocale } = useLocale()
  return (
    <label className="relative flex items-center">
      <span className="sr-only">{t('shell.language')}</span>
      <Icon name="globe" className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" />
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="h-10 cursor-pointer appearance-none rounded-full border border-slate-200 bg-surface pl-9 pr-4 text-sm text-slate-900 transition-colors duration-150 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        {LOCALES.map((l) => (
          <option key={l.id} value={l.id} lang={l.intl}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}
