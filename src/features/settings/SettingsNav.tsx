import { NavLink } from 'react-router-dom'
import { t } from '../../i18n'

/** Settings sections, as underlined tabs. Each is its own route so the presenter can deep link. */
export function SettingsNav() {
  const links = [
    { to: '/settings', label: t('settings.entitlements'), end: true },
    { to: '/settings/configuration', label: t('config.title'), end: true },
    { to: '/settings/implementation', label: t('impl.title'), end: true },
  ]
  return (
    <nav aria-label={t('settings.sections')} className="mb-6 flex gap-1 border-b border-slate-200">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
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
