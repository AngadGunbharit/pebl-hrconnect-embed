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
import { t, tr } from '../../i18n'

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
      title={t('act.title')}
      subtitle={t('act.subtitle')}
      aside={<SpecialistButton />}
    >
      <div className="grid grid-cols-2 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Icon name="building" className="h-4 w-4 text-brand-700" /> {t('act.company')}
            </h2>
            <span className="text-xs font-medium text-brand-700">{t('hire.fromHRConnect')}</span>
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <Row label={t('act.legalName')} value={company.legalName} />
            <Row label={t('act.address')} value={company.address} />
            <Row label={t('act.taxId')} value={company.taxId} />
            <Row label={t('act.billing')} value={`${billing.name}, ${billing.title}`} />
            <Row label={t('act.invoices')} value={t('act.invoicesValue')} />
          </dl>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Icon name="lock" className="h-4 w-4 text-brand-700" /> {t('act.deposit')}
            </h2>
            <EstimateTag />
          </div>
          <div className="mt-3 text-3xl font-semibold text-slate-900">{formatMoney(deposit, e.currency)}</div>
          <div className="text-sm text-slate-600">{t('act.depositSub', { amount: formatMoney(e.usd.monthlyTotal, 'USD') })}</div>
          <p className="mt-3 text-sm text-slate-700">
            <span className="font-medium">{t('act.why')}</span> {t('act.whyBody', { name: hire.firstName, country: countries[hire.country].name })}
          </p>
          <fieldset className="mt-4 space-y-2 text-sm">
            <legend className="sr-only">{t('act.whenPay')}</legend>
            <Choice checked={payNow} onChange={() => setPayNow(true)} label={t('act.payNow')} note={t('act.payNowNote')} />
            <Choice
              checked={!payNow}
              onChange={() => setPayNow(false)}
              label={t('act.payLater')}
              note={t('act.payLaterNote', { name: hire.firstName })}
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
            className="mt-0.5 h-4 w-4 cursor-pointer accent-brand-700"
          />
          <span className="text-slate-800">
            {tr('act.agree', {
              terms: (
                <button type="button" onClick={() => setShowTerms(true)} className="cursor-pointer font-medium text-brand-700 underline">
                  {t('act.terms')}
                </button>
              ),
              company: company.legalName.replace(/\.$/, ''),
            })}
          </span>
        </label>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-6">
        <Button variant="secondary" icon="arrowLeft" onClick={() => navigate(`/hire/${hire.country}`)}>
          {t('common.back')}
        </Button>
        <Button
          disabled={!agreed}
          iconRight="arrowRight"
          onClick={() => {
            dispatch({ type: 'activate', payDepositNow: payNow })
            navigate('/hire/approval')
          }}
        >
          {t('act.activate')}
        </Button>
      </div>

      {showTerms && (
        <Modal title={t('act.termsTitle')} onClose={() => setShowTerms(false)}>
          <ul className="space-y-2 text-sm text-slate-700">
            <li>{t('act.t1')}</li>
            <li>{t('act.t2')}</li>
            <li>{t('act.t3')}</li>
            <li>{t('act.t4')}</li>
          </ul>
          <p className="mt-4 text-xs text-slate-500">{t('act.demoOnly')}</p>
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
      <input type="radio" name="deposit" checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 cursor-pointer accent-brand-700" />
      <span>
        <span className="font-medium text-slate-900">{label}</span>
        <span className="block text-slate-600">{note}</span>
      </span>
    </label>
  )
}
