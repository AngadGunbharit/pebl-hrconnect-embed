import { useMemo, useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { ButtonLink, Card, EstimateTag, PageHeader, PoweredByPebl } from '../../components/ui'
import { contractors } from '../../data/contractors'
import { formatShortDate } from '../../lib/dates'
import { formatMoney, formatNumber } from '../../lib/money'
import { PersonCard } from './PersonCard'
import { useWorkforce } from './workforce'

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
        title="People"
        subtitle="Everyone at Northwind Labs, wherever they work and however they're employed."
        actions={
          <ButtonLink to="/people/new" icon="plus">
            Add employee
          </ButtonLink>
        }
      />

      {state.flags.contractor_conversion && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-theme border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div>
              <div className="font-semibold text-amber-950">You pay {contractors.length} contractors in Brazil.</div>
              <p className="text-sm text-amber-900">See misclassification risk and the cost to convert.</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <PoweredByPebl />
            <ButtonLink to="/people/contractors" variant="secondary" iconRight="arrowRight">
              See risk and cost
            </ButtonLink>
          </div>
        </div>
      )}

      {/* One summary panel split by hairlines, not three boxed stat cards. */}
      <Card className="mb-6 grid grid-cols-3 divide-x divide-slate-200">
        <Stat
          label="Active employees"
          value={`${formatNumber(activeHeadcount)} people`}
          note={
            upcomingHire
              ? `+${upcomingCount} upcoming: ${upcomingHire.firstName} ${upcomingHire.lastName} starts ${formatShortDate(upcomingHire.startDate)}`
              : activeHire
                ? `Includes ${activeHire.firstName} ${activeHire.lastName} (EOR · Pebl)`
                : 'Across all entities'
          }
        />
        <Stat
          label="Monthly people cost (active)"
          value={formatMoney(activeMonthlyCostUsd, 'USD', { compact: true })}
          note={
            upcomingHire
              ? `Committed: +${formatMoney(committedMonthlyCostUsd, 'USD')} a month from ${formatShortDate(upcomingHire.startDate)}`
              : 'Salary, taxes and benefits'
          }
          estimate
        />
        <Stat label="Countries" value={`${countries} countries`} note={activeHire ? 'United States, United Kingdom, Portugal' : 'United States, United Kingdom'} />
      </Card>

      <div className="mb-4 flex items-center justify-between">
        <div className="relative w-80">
          <Icon name="search" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <label htmlFor="people-search" className="sr-only">
            Search people
          </label>
          <input
            id="people-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, title or city"
            className="w-full rounded-theme border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <span className="text-sm text-slate-600">
          Showing {shown.length} of {formatNumber(activeHeadcount)} active people
        </span>
      </div>

      {upcoming.length > 0 && !query && (
        <section className="mb-6" aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" className="mb-3 text-[15px] font-semibold text-slate-900">
            Upcoming · signed, not started
          </h2>
          <div className="grid grid-cols-4 gap-4">
            {upcoming.map((p) => (
              <PersonCard key={p.id} person={p} startsLater today={state.now} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && !query && (
        <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Active</h2>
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
      <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-slate-600">{note}</div>
    </div>
  )
}
