/**
 * Building blocks of the embedded Pebl component. They use only HRConnect's
 * theme tokens (brand color, radius, font) plus a plain-text "Powered by Pebl" mark.
 */
import { useState, type ReactNode } from 'react'
import type { CountryCode } from '../config/flags'
import { countries } from '../data/countries'
import { specialist } from '../data/people'
import { estimateCost, type CostEstimate } from '../features/quote/estimateCost'
import { formatMoney } from '../lib/money'
import { Icon } from './Icon'
import { useToast } from './Toast'
import { Avatar, Button, EstimateTag, Modal, PoweredByPebl } from './ui'

export function PeblFrame({
  title,
  subtitle,
  children,
  aside,
}: {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <section className="rounded-theme border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
            <Icon name="globe" className="h-4 w-4" />
            Hire internationally
          </div>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <PoweredByPebl />
          {aside}
        </div>
      </header>
      <div className="p-6">{children}</div>
    </section>
  )
}

/** A human specialist, one click away (design rule: act like a consultant). */
export function SpecialistButton({ label = 'Ask a specialist', variant = 'ghost' }: { label?: string; variant?: 'primary' | 'ghost' | 'secondary' }) {
  const [open, setOpen] = useState(false)
  const toast = useToast()
  return (
    <>
      <Button variant={variant} icon="headset" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {open && (
        <Modal
          title="Talk to a Pebl specialist"
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Not now
              </Button>
              <Button
                icon="message"
                onClick={() => {
                  setOpen(false)
                  toast(`Message sent. ${specialist.name} ${specialist.responseTime.toLowerCase()}.`)
                }}
              >
                Send a message
              </Button>
            </>
          }
        >
          <div className="flex items-center gap-4">
            <Avatar name={specialist.name} size="lg" tone="brand" />
            <div>
              <div className="font-semibold text-slate-900">{specialist.name}</div>
              <div className="text-sm text-slate-600">{specialist.role}</div>
              <div className="mt-1 text-sm text-slate-600">
                Speaks {specialist.languages}. {specialist.responseTime}.
              </div>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-700">
            Ask anything about this hire: pay, benefits, contracts or local rules. Your message arrives with the
            hire details attached, so you don't have to explain twice.
          </p>
        </Modal>
      )}
    </>
  )
}

export function useEstimate(country: CountryCode, salary: number, includePopularBenefit: boolean): CostEstimate {
  return estimateCost(country, salary, { includePopularBenefit })
}

/** Cost breakdown table. Every figure labeled "Estimate · illustrative". */
export function CostBreakdown({
  country,
  salary,
  includePopularBenefit = false,
  compact = false,
}: {
  country: CountryCode
  salary: number
  includePopularBenefit?: boolean
  compact?: boolean
}) {
  const c = countries[country]
  const e = estimateCost(country, salary, { includePopularBenefit })
  const m = (n: number) => formatMoney(n, e.currency)
  const usd = (n: number) => formatMoney(n, 'USD')

  const rows: [string, string, string?][] = [
    ['Gross salary', m(e.gross), c.instalments !== 12 ? `Paid as ${e.instalments} instalments of ${m(e.instalmentAmount)}` : undefined],
    [`Employer contributions (${(c.employerRate * 100).toFixed(2).replace(/\.?0+$/, '')}%)`, m(e.employerContributions), 'Social security, set by law'],
    ...(e.benefits ? ([[c.popularBenefit!.label, m(e.benefits), `${m(c.popularBenefit!.monthly)} a month`]] as [string, string, string][]) : []),
    ['Pebl fee', m(e.peblFee), 'From $399 per employee per month'],
  ]

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">What it costs</h2>
        <EstimateTag />
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-3 ${compact ? '' : ''}`}>
        <div className="rounded-theme bg-brand-50 p-4">
          <div className="text-xs font-medium text-brand-800">Monthly total</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{m(e.monthlyTotal)}</div>
          <div className="text-xs text-slate-600">≈ {usd(e.usd.monthlyTotal)} a month</div>
        </div>
        <div className="rounded-theme bg-slate-50 p-4">
          <div className="text-xs font-medium text-slate-700">Annual total</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">{m(e.annualTotal)}</div>
          <div className="text-xs text-slate-600">≈ {usd(e.usd.annualTotal)} a year</div>
        </div>
      </div>
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Annual cost breakdown</caption>
        <tbody>
          {rows.map(([label, value, note]) => (
            <tr key={label} className="border-b border-slate-100 last:border-0">
              <th scope="row" className="py-2 text-left font-normal text-slate-700">
                {label}
                {note && !compact && <div className="text-xs text-slate-500">{note}</div>}
              </th>
              <td className="py-2 text-right font-medium tabular-nums text-slate-900">
                {value} <span className="text-xs font-normal text-slate-500">/ year</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">
        USD at a fixed demo rate: 1 {e.currency} = ${e.usdPerUnit.toFixed(e.usdPerUnit < 0.01 ? 5 : 2)}. Not Pebl pricing or legal advice.
      </p>
    </div>
  )
}
