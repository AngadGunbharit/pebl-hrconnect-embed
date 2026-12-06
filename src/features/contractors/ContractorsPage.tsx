/**
 * Contractor conversion (behind the contractor_conversion flag).
 * Answer first: misclassification risk and the cost to convert, before any commitment.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PoweredByPebl } from '../../components/ui'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, Button, ButtonLink, Callout, Card, EstimateTag, Modal, PageHeader } from '../../components/ui'
import { contractorRisk, contractors, SIGNAL_LABELS, type Contractor } from '../../data/contractors'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatDate, parseDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'

/** Illustrative: what back pay could look like if a contractor were reclassified. */
function conversionNumbers(k: Contractor, now: string) {
  const c = countries[k.country]
  const today = k.monthlyFee * 12
  // Same monthly pay as an employee, plus the 13th salary.
  const asEmployee = estimateCost(k.country, k.monthlyFee * c.instalments).annualTotal
  const years = Math.max(0, (parseDate(now).getTime() - parseDate(k.since).getTime()) / (365.25 * 24 * 3600 * 1000))
  // 13th salary + vacation with one-third bonus + 8% FGTS, for each year worked.
  const exposure = Math.round(years * k.monthlyFee * (1 + 4 / 3 + 0.08 * 12))
  return { currency: c.currency, usdPerUnit: c.usdPerUnit, today, asEmployee, extra: asEmployee - today, exposure, years }
}

export function ContractorsPage() {
  const { state } = useStore()

  if (!state.flags.contractor_conversion) {
    return (
      <>
        <PageHeader title="Contractors" />
        <Callout
          tone="neutral"
          title="Contractor conversion is turned off for Northwind Labs."
          action={
            <ButtonLink to="/settings" variant="secondary">
              Open Settings
            </ButtonLink>
          }
        >
          An admin can turn it on in Settings → Entitlements.
        </Callout>
      </>
    )
  }

  const high = contractors.filter((k) => contractorRisk(k).level === 'high')

  return (
    <>
      <Link to="/people" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> People
      </Link>
      <PageHeader
        title="Contractors in Brazil"
        subtitle="You pay 3 contractors in Brazil through HRConnect Payments. Here is the risk, and what converting them would cost."
        actions={
          <>
            <PoweredByPebl />
            <SpecialistButton />
          </>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-4">
        <Callout tone="warning" icon="shield" title={`${high.length} of ${contractors.length} look like employees under Brazilian law`}>
          Working full time, under your managers, for over a year are the signs Brazilian labour courts look for.
        </Callout>
        <Callout tone="brand" icon="lightbulb" title="What similar companies do">
          7 in 10 software companies your size convert long-term, full-time contractors within 3 months of spotting the risk.
        </Callout>
        <Callout tone="info" icon="info" title={`Our recommendation: convert ${high.map((k) => k.name.split(' ')[0]).join(' and ')} first`}>
          Beatriz works part time on projects with her own tools. She can stay a contractor.
        </Callout>
      </div>

      <div className="space-y-4">
        {contractors.map((k) => (
          <ContractorCard key={k.id} k={k} />
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        Risk signals and amounts are illustrative for this demo. Not legal advice. Costs keep each person's current monthly pay and
        add the 13th salary.
      </p>
    </>
  )
}

function ContractorCard({ k }: { k: Contractor }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [confirming, setConfirming] = useState(false)
  const risk = contractorRisk(k)
  const n = conversionNumbers(k, state.now)
  const m = (v: number) => formatMoney(v, n.currency)
  const requested = state.conversionsRequested.includes(k.id)
  const manager = findPerson(k.managerId)
  const riskTone = risk.level === 'high' ? 'danger' : risk.level === 'medium' ? 'warning' : 'success'

  return (
    <Card className="p-5">
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-4">
          <div className="flex items-center gap-3">
            <Avatar name={k.name} />
            <div>
              <div className="font-semibold text-slate-900">{k.name}</div>
              <div className="text-sm text-slate-600">
                {k.role} · {k.city}
              </div>
            </div>
          </div>
          <div className="mt-3 text-sm text-slate-600">
            Contractor since {formatDate(k.since)} · works with {manager?.name}
          </div>
          <div className="mt-3">
            <Badge tone={riskTone} icon={risk.level === 'low' ? 'check' : 'alert'}>
              {risk.level === 'high' ? 'High risk' : risk.level === 'medium' ? 'Medium risk' : 'Low risk'} · {risk.count} of 5 signs
            </Badge>
          </div>
        </div>

        <ul className="col-span-4 space-y-1.5 text-sm">
          {(Object.keys(SIGNAL_LABELS) as (keyof Contractor['signals'])[]).map((s) => (
            <li key={s} className={`flex items-start gap-2 ${k.signals[s] ? 'text-slate-900' : 'text-slate-500'}`}>
              <Icon name={k.signals[s] ? 'alert' : 'check'} className={`mt-0.5 h-4 w-4 shrink-0 ${k.signals[s] ? 'text-amber-700' : 'text-slate-400'}`} />
              <span>
                {SIGNAL_LABELS[s]}
                <span className="sr-only">{k.signals[s] ? ': yes' : ': no'}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="col-span-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-900">Cost to convert</div>
            <EstimateTag />
          </div>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Today, as a contractor</dt>
              <dd className="tabular-nums text-slate-900">{m(n.today)} / year</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">As an employee via Pebl</dt>
              <dd className="tabular-nums text-slate-900">{m(n.asEmployee)} / year</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5 font-semibold">
              <dt className="text-slate-900">Extra cost</dt>
              <dd className="tabular-nums text-slate-900">
                +{m(n.extra)} / year <span className="font-normal text-slate-500">(≈ {formatMoney(n.extra * n.usdPerUnit, 'USD')})</span>
              </dd>
            </div>
            {risk.level !== 'low' && (
              <div className="flex justify-between text-red-800">
                <dt>Possible back pay if reclassified</dt>
                <dd className="tabular-nums">{m(n.exposure)}</dd>
              </div>
            )}
          </dl>
          <div className="mt-4">
            {requested ? (
              <Badge tone="success" icon="check">
                Conversion requested · Pebl confirms within 1 business day
              </Badge>
            ) : risk.level === 'low' ? (
              <span className="text-sm text-slate-600">No action needed.</span>
            ) : (
              <Button variant={risk.level === 'high' ? 'primary' : 'secondary'} onClick={() => setConfirming(true)}>
                Convert through Pebl
              </Button>
            )}
          </div>
        </div>
      </div>

      {confirming && (
        <Modal
          title={`Convert ${k.name} to an employee`}
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                Not now
              </Button>
              <Button
                onClick={() => {
                  dispatch({ type: 'requestConversion', contractorId: k.id })
                  setConfirming(false)
                  toast(`Conversion requested for ${k.name}. Pebl drafts a Brazilian employment contract.`)
                }}
              >
                Request conversion
              </Button>
            </>
          }
        >
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Pebl drafts a Brazilian employment contract (CLT) with the same monthly pay: {m(k.monthlyFee)}.</li>
            <li>Your approval rules apply, like any other hire.</li>
            <li>{k.name.split(' ')[0]} signs, and the contractor agreement ends the day employment starts.</li>
            <li>A Pebl specialist reviews past work for back-pay risk and tells you before anything is final.</li>
          </ol>
          <p className="mt-4 text-xs text-slate-500">Nothing is committed until you approve the contract.</p>
        </Modal>
      )}
    </Card>
  )
}
