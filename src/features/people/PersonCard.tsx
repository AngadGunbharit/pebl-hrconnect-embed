import { Link } from 'react-router-dom'
import { Avatar, Badge } from '../../components/ui'
import { countries } from '../../data/countries'
import { findPerson, type Person } from '../../data/people'
import { formatShortDate } from '../../lib/dates'
import { t } from '../../i18n'

/** The same card for every employee. EOR hires only differ by one tag. */
export function PersonCard({ person, startsLater, today }: { person: Person; startsLater?: boolean; today: string }) {
  const manager = findPerson(person.managerId)
  const notStarted = startsLater && person.startDate > today.slice(0, 10)
  return (
    <Link
      to={`/people/${person.id}`}
      className="group block cursor-pointer rounded-theme border border-slate-200 bg-surface p-4 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-slate-400 motion-reduce:hover:translate-y-0"
    >
      <div className="flex items-start gap-3">
        <Avatar name={person.name} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-slate-900 group-hover:text-brand-800">{person.name}</div>
          <div className="truncate text-sm text-slate-600">{person.title}</div>
        </div>
      </div>
      <dl className="mt-3 space-y-1 text-xs text-slate-600">
        <div>
          <dt className="sr-only">{t('card.deptManager')}</dt>
          <dd className="truncate">
            {person.department}
            {manager && t('card.reportsTo', { name: manager.name })}
          </dd>
        </div>
        <div>
          <dt className="sr-only">{t('card.location')}</dt>
          <dd>
            {person.city}, {countries[person.country].name}
          </dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {person.employment === 'eor' ? <Badge tone="brand">{t('card.eor')}</Badge> : <Badge>{t('card.entity', { country: person.country })}</Badge>}
        {notStarted && <Badge tone="info">{t('card.starts', { date: formatShortDate(person.startDate) })}</Badge>}
      </div>
    </Link>
  )
}
