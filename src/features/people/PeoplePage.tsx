import { featureOn } from '../../config/flags'
import { useMemo, useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { ButtonLink, Card, EstimateTag, PageHeader, PoweredByPebl } from '../../components/ui'
import { contractors } from '../../data/contractors'
import { formatShortDate } from '../../lib/dates'
import { formatMoney, formatNumber } from '../../lib/money'
import { PersonCard } from './PersonCard'
import { PeopleNav } from './OrgChartPage'
import { useWorkforce } from './workforce'
import { countryName, t, tp } from '../../i18n'
import { company } from '../../data/company'

export function PeoplePage() {
  const { state } = useStore()
  const { people, upcoming, activeHeadcount, upcomingCount, activeMonthlyCostUsd, committedMonthlyCostUsd, activeHire, upcomingHire } = useWorkforce()
  const [query, setQuery] = useState('')

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    // Newest first, so a new hire is easy to spot, but in the same list as everyone.
    const upcomingIds = new Set(upcoming.map((p) => p.id))
    const sorted = [...people].filter((p) => !upcomingIds.has(p.id)).sort((a, b) => b.startDate.localeCompare(a.startDate))
    return q ? sorted.filter((p) => `${p.name} ${p.title} ${p.department} ${p.city}`.toLowerCase().includes(q)) : sorted
  }, [people, upcoming, query])

  const countries = new Set(people.filter((p) => !upcoming.includes(p)).map((p) => p.country)).size

  return (
    <>
      <PageHeader
        title={t('nav.people')}
        subtitle={t('people.subtitle')}
        actions={
          <ButtonLink to="/people/new" icon="plus">
            {t('add.title')}
          </ButtonLink>
        }
      />

      <PeopleNav />

      {featureOn(state, 'contractor_conversion') && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-theme border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div>
              <div className="font-semibold text-amber-950">{t('people.contractorsTitle', { count: contractors.length })}</div>
              <p className="text-sm text-amber-900">{t('people.contractorsBody')}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <PoweredByPebl />
            <ButtonLink to="/people/contractors" variant="secondary" iconRight="arrowRight">
              {t('people.seeRisk')}
            </ButtonLink>
          </div>
        </div>
      )}

      {/* One summary panel split by hairlines, not three boxed stat cards. */}
      <Card className="mb-6 grid grid-cols-3 divide-x divide-slate-200">
        <Stat
          label={t('people.active')}
          value={tp('people.count', activeHeadcount, { count: formatNumber(activeHeadcount) })}
          note={
            upcomingHire
              ? t('people.upcomingNote', { n: upcomingCount, name: `${upcomingHire.firstName} ${upcomingHire.lastName}`, date: formatShortDate(upcomingHire.startDate) })
              : activeHire
                ? t('people.includesNote', { name: `${activeHire.firstName} ${activeHire.lastName}` })
                : t('people.allEntities')
          }
        />
        <Stat
          label={t('people.monthlyCost')}
          value={formatMoney(activeMonthlyCostUsd, 'USD', { compact: true })}
          note={
            upcomingHire
              ? t('people.committedNote', { amount: formatMoney(committedMonthlyCostUsd, 'USD'), date: formatShortDate(upcomingHire.startDate) })
              : t('people.costNote')
          }
          estimate
        />
        <Stat
          label={t('people.countries')}
          value={tp('people.countriesValue', countries)}
          note={[...company.entities, ...(activeHire ? [activeHire.country] : [])].map((c) => countryName(c)).join(', ')}
        />
      </Card>

      <div className="mb-4 flex items-center justify-between">
        <div className="relative w-80">
          <Icon name="search" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <label htmlFor="people-search" className="sr-only">
            {t('people.search')}
          </label>
          <input
            id="people-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('people.searchPlaceholder')}
            className="w-full rounded-theme border border-slate-300 bg-surface py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <span className="text-sm text-slate-600">
          {t('people.showing', { n: shown.length, total: formatNumber(activeHeadcount) })}
        </span>
      </div>

      {upcoming.length > 0 && !query && (
        <section className="mb-6" aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="mb-3 text-[17px] font-semibold text-slate-900">
            {t('people.upcoming')}
          </h2>
          <div className="grid grid-cols-4 gap-4">
            {upcoming.map((p) => (
              <PersonCard key={p.id} person={p} startsLater today={state.now} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && !query && (
        <h2 className="mb-3 text-[17px] font-semibold text-slate-900">{t('people.activeHeading')}</h2>
      )}
      <div className="grid grid-cols-4 gap-4">
        {shown.map((p) => (
          <PersonCard key={p.id} person={p} startsLater today={state.now} />
        ))}
      </div>
    </>
  )
}

function Stat({ label, value, note, estimate }: { label: string; value: string; note: string; estimate?: boolean }) {
  return (
    <div className="px-6 py-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="text-sm text-slate-600">{label}</div>
        {estimate && <EstimateTag />}
      </div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-600">{note}</div>
    </div>
  )
}
