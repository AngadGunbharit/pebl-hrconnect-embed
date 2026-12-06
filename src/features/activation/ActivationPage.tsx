import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PeblFrame, SpecialistButton } from '../../components/pebl'
import { Button, Card, EstimateTag, Modal } from '../../components/ui'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'

/** One-time, per company: click-through terms, details from HRConnect, a clear deposit. */
export function ActivationPage() {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [agreed, setAgreed] = useState(false)
  const [payNow, setPayNow] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const hire = state.hire

  if (!hire) return <Navigate to="/people/new" replace />
  if (state.activated) return <Navigate to="/hire/approval" replace />

  const e = estimateCost(hire.country, hire.salary, { includePopularBenefit: hire.includePopularBenefit })
  const deposit = e.monthlyTotal
  const billing = findPerson(company.billingContactId)!

  return (
    <PeblFrame
      title="Turn on international hiring for Northwind Labs"
      subtitle="One time only. Accept the standard terms online and you can hire today. Takes about a minute."
      aside={<SpecialistButton />}
    >
      <div className="grid grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Icon name="building" className="h-4 w-4 text-brand-700" /> Company details
            </h2>
            <span className="text-xs font-medium text-brand-700">From HRConnect</span>
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <Row label="Legal name" value={company.legalName} />
            <Row label="Registered address" value={company.address} />
            <Row label="Tax ID" value={company.taxId} />
            <Row label="Billing contact" value={`${billing.name}, ${billing.title}`} />
            <Row label="Invoices" value="Monthly, in USD, by ACH" />
          </dl>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Icon name="lock" className="h-4 w-4 text-brand-700" /> Security deposit
            </h2>
            <EstimateTag />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900">{formatMoney(deposit, e.currency)}</div>
          <div className="text-sm text-slate-600">≈ {formatMoney(e.usd.monthlyTotal, 'USD')}, one time, for this hire</div>
          <p className="mt-3 text-sm text-slate-700">
            <span className="font-medium">Why:</span> it covers one month of {hire.firstName}'s salary and employer costs, so
            payroll in {countries[hire.country].name} is never late. It's refunded when the employment ends.
          </p>
          <fieldset className="mt-4 space-y-2 text-sm">
            <legend className="sr-only">When to pay the deposit</legend>
            <Choice checked={payNow} onChange={() => setPayNow(true)} label="Pay now by ACH" note="Fastest. Nothing waits on you later." />
            <Choice
              checked={!payNow}
              onChange={() => setPayNow(false)}
              label="Pay before the contract goes out"
              note={`We'll remind you. The contract can't go to ${hire.firstName} until it's paid.`}
            />
          </fieldset>
        </Card>
      </div>

      <div className="mt-6 rounded-theme border border-slate-200 p-5">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(ev) => setAgreed(ev.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--brand-700)]"
          />
          <span className="text-slate-800">
            I agree to the{' '}
            <button type="button" onClick={() => setShowTerms(true)} className="cursor-pointer font-medium text-brand-700 underline">
              Pebl Embedded Employment Terms
            </button>{' '}
            on behalf of {company.legalName} These replace a master services agreement for hires made in HRConnect.
          </span>
        </label>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-6">
        <Button variant="secondary" icon="arrowLeft" onClick={() => navigate(`/hire/${hire.country}`)}>
          Back
        </Button>
        <Button
          disabled={!agreed}
          iconRight="arrowRight"
          onClick={() => {
            dispatch({ type: 'activate', payDepositNow: payNow })
            navigate('/hire/approval')
          }}
        >
          Activate and continue
        </Button>
      </div>

      {showTerms && (
        <Modal title="Pebl Embedded Employment Terms: summary" onClose={() => setShowTerms(false)}>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>Pebl becomes the legal employer in countries where you have no entity. You direct the day-to-day work.</li>
            <li>You pay a monthly invoice: salary, employer costs, benefits and the Pebl fee.</li>
            <li>A refundable deposit of about one month of cost applies per employee.</li>
            <li>Either side can end the service with 30 days' notice. Local employment law always applies.</li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">Demo summary only. Not real Pebl terms.</p>
        </Modal>
      )}
    </PeblFrame>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-36 shrink-0 text-slate-600">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  )
}

function Choice({ checked, onChange, label, note }: { checked: boolean; onChange: () => void; label: string; note: string }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-theme border p-3 ${checked ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
      <input type="radio" name="deposit" checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--brand-700)]" />
      <span>
        <span className="font-medium text-slate-900">{label}</span>
        <span className="block text-slate-600">{note}</span>
      </span>
    </label>
  )
}
