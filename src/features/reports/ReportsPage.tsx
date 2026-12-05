import { Icon } from '../../components/Icon'
import { Card, EstimateTag, PageHeader } from '../../components/ui'
import { countries } from '../../data/countries'
import { formatDate } from '../../lib/dates'
import { formatMoney, formatNumber } from '../../lib/money'
import { useWorkforce } from '../people/workforce'

/** Headcount by country. Illustrative split of the 400-person company. */
const BASE = [
  { country: 'United States', how: 'Northwind Labs, Inc.', people: 318, costUsd: 49_100_000 },
  { country: 'United Kingdom', how: 'Northwind Labs Ltd', people: 82, costUsd: 9_300_000 },
]

export function ReportsPage() {
  const { activeHeadcount, activeAnnualCostUsd, activeHire, upcomingHire, hireCost, committedMonthlyCostUsd } = useWorkforce()
  // Only people who have started count. Signed, not-started hires show as committed cost below.
  const rows =
    activeHire && hireCost ? [...BASE, { country: countries[activeHire.country].name, how: 'Pebl (employer of record)', people: 1, costUsd: hireCost.annualTotal }] : BASE
  const max = Math.max(...rows.map((r) => r.people))

  return (
    <>
      <PageHeader title="Reports" subtitle="Headcount and people cost, one workforce." />
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Active headcount by country</h2>
          <EstimateTag />
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="pb-2 font-semibold">Country</th>
              <th scope="col" className="pb-2 font-semibold">Employed by</th>
              <th scope="col" className="w-1/3 pb-2 font-semibold">People</th>
              <th scope="col" className="pb-2 text-right font-semibold">Annual cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.country}>
                <td className="py-3 font-medium text-slate-900">{r.country}</td>
                <td className="py-3 text-slate-700">{r.how}</td>
                <td className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-brand-600" style={{ width: `${Math.max(1, (r.people / max) * 100)}%` }} />
                    </div>
                    <span className="w-20 text-right tabular-nums text-slate-900">{formatNumber(r.people)} {r.people === 1 ? 'person' : 'people'}</span>
                  </div>
                </td>
                <td className="py-3 text-right tabular-nums text-slate-900">{formatMoney(r.costUsd, 'USD')}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-3">Total</td>
              <td />
              <td className="py-3 text-right tabular-nums">{formatNumber(activeHeadcount)} people</td>
              <td className="py-3 text-right tabular-nums">{formatMoney(activeAnnualCostUsd, 'USD')}</td>
            </tr>
          </tbody>
        </table>
        {upcomingHire && (
          <p className="mt-4 flex items-start gap-2 rounded-theme bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-inset ring-sky-200">
            <Icon name="calendar" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <span className="font-semibold">Upcoming, not counted yet:</span> {upcomingHire.firstName} {upcomingHire.lastName},{' '}
              {countries[upcomingHire.country].name} (EOR · Pebl), starts {formatDate(upcomingHire.startDate)}. Committed cost{' '}
              {formatMoney(committedMonthlyCostUsd, 'USD')} a month from that date.
            </span>
          </p>
        )}
      </Card>
    </>
  )
}
