import { Icon } from '../../components/Icon'
import { Card, EstimateTag, PageHeader } from '../../components/ui'
import { entityWorkforce } from '../../data/company'
import { countries } from '../../data/countries'
import { formatDate } from '../../lib/dates'
import { formatMoney, formatNumber } from '../../lib/money'
import { useWorkforce } from '../people/workforce'
import { t, tp } from '../../i18n'

export function ReportsPage() {
  /** Headcount by country, from the same data Home uses. */
  const BASE = entityWorkforce().map((w) => ({ country: countries[w.code].name, how: w.entity, people: w.people, costUsd: w.annualCostUsd }))
  const { activeHeadcount, activeAnnualCostUsd, activeHire, upcomingHire, hireCost, committedMonthlyCostUsd } = useWorkforce()
  // Only people who have started count. Signed, not-started hires show as committed cost below.
  const rows =
    activeHire && hireCost ? [...BASE, { country: countries[activeHire.country].name, how: t('reports.peblEor'), people: 1, costUsd: hireCost.annualTotal }] : BASE
  const max = Math.max(...rows.map((r) => r.people))

  return (
    <>
      <PageHeader title={t('nav.reports')} subtitle={t('reports.subtitle')} />
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{t('reports.title')}</h2>
          <EstimateTag />
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-slate-600">
              <th scope="col" className="pb-2 font-semibold">{t('reports.col.country')}</th>
              <th scope="col" className="pb-2 font-semibold">{t('reports.col.by')}</th>
              <th scope="col" className="w-1/3 pb-2 font-semibold">{t('reports.col.people')}</th>
              <th scope="col" className="pb-2 text-right font-semibold">{t('reports.col.cost')}</th>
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
                    <span className="w-24 text-right text-slate-900">{tp('people.count', r.people, { count: formatNumber(r.people) })}</span>
                  </div>
                </td>
                <td className="py-3 text-right text-slate-900">{formatMoney(r.costUsd, 'USD')}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="py-3">{t('reports.total')}</td>
              <td />
              <td className="py-3 text-right">{tp('people.count', activeHeadcount, { count: formatNumber(activeHeadcount) })}</td>
              <td className="py-3 text-right">{formatMoney(activeAnnualCostUsd, 'USD')}</td>
            </tr>
          </tbody>
        </table>
        {upcomingHire && (
          <p className="mt-4 flex items-start gap-2 rounded-theme bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-inset ring-sky-200">
            <Icon name="calendar" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <span className="font-semibold">{t('reports.upcomingTitle')}</span>{' '}
              {t('reports.upcomingBody', {
                name: `${upcomingHire.firstName} ${upcomingHire.lastName}`,
                country: countries[upcomingHire.country].name,
                date: formatDate(upcomingHire.startDate),
                amount: formatMoney(committedMonthlyCostUsd, 'USD'),
              })}
            </span>
          </p>
        )}
      </Card>
    </>
  )
}
