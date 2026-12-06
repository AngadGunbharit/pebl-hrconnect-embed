/**
 * Contractor conversion (behind the contractor_conversion flag).
 * Answer first: misclassification risk and the cost to convert, before any commitment.
 */
import { featureOn } from '../../config/flags'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PoweredByPebl } from '../../components/ui'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, Button, ButtonLink, Callout, Card, EstimateTag, Modal, PageHeader } from '../../components/ui'
import { contractorRisk, contractors, signalLabel, SIGNALS, type Contractor } from '../../data/contractors'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatDate, parseDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'
import { t } from '../../i18n'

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

  if (!featureOn(state, 'contractor_conversion')) {
    return (
      <>
        <PageHeader title={t('ctr.title')} />
        <Callout
          tone="neutral"
          title={t('ctr.off')}
          action={
            <ButtonLink to="/settings" variant="secondary">
              {t('add.openSettings')}
            </ButtonLink>
          }
        >
          {t('ctr.offBody')}
        </Callout>
      </>
    )
  }

  const high = contractors.filter((k) => contractorRisk(k).level === 'high')

  return (
    <>
      <Link to="/people" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> {t('nav.people')}
      </Link>
      <PageHeader
        title={t('ctr.pageTitle')}
        subtitle={t('ctr.subtitle')}
        actions={
          <>
            <PoweredByPebl />
            <SpecialistButton />
          </>
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-4">
        <Callout tone="warning" icon="shield" title={t('ctr.lookLike', { n: high.length, total: contractors.length })}>
          {t('ctr.lookLikeBody')}
        </Callout>
        <Callout tone="brand" icon="lightbulb" title={t('quote.similar')}>
          {t('ctr.similarBody')}
        </Callout>
        <Callout tone="info" icon="info" title={t('ctr.recommend', { names: high.map((k) => k.name.split(' ')[0]).join(t('add.and')) })}>
          {t('ctr.recommendBody')}
        </Callout>
      </div>

      <div className="space-y-4">
        {contractors.map((k) => (
          <ContractorCard key={k.id} k={k} />
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        {t('ctr.foot')}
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
            {t('ctr.since', { date: formatDate(k.since), manager: manager?.name ?? '' })}
          </div>
          <div className="mt-3">
            <Badge tone={riskTone} icon={risk.level === 'low' ? 'check' : 'alert'}>
              {t('ctr.signs', { level: t(risk.level === 'high' ? 'ctr.high' : risk.level === 'medium' ? 'ctr.medium' : 'ctr.low'), n: risk.count })}
            </Badge>
          </div>
        </div>

        <ul className="col-span-4 space-y-1.5 text-sm">
          {SIGNALS.map((s) => (
            <li key={s} className={`flex items-start gap-2 ${k.signals[s] ? 'text-slate-900' : 'text-slate-500'}`}>
              <Icon name={k.signals[s] ? 'alert' : 'check'} className={`mt-0.5 h-4 w-4 shrink-0 ${k.signals[s] ? 'text-amber-700' : 'text-slate-400'}`} />
              <span>
                {signalLabel(s)}
                <span className="sr-only">{k.signals[s] ? t('ctr.yes') : t('ctr.no')}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="col-span-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-900">{t('ctr.cost')}</div>
            <EstimateTag />
          </div>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">{t('ctr.today')}</dt>
              <dd className="text-slate-900">{t('ctr.perYear', { amount: m(n.today) })}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">{t('ctr.asEmployee')}</dt>
              <dd className="text-slate-900">{t('ctr.perYear', { amount: m(n.asEmployee) })}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5 font-semibold">
              <dt className="text-slate-900">{t('ctr.extra')}</dt>
              <dd className="text-slate-900">
                +{t('ctr.perYear', { amount: m(n.extra) })} <span className="font-normal text-slate-500">(≈ {formatMoney(n.extra * n.usdPerUnit, 'USD')})</span>
              </dd>
            </div>
            {risk.level !== 'low' && (
              <div className="flex justify-between text-red-800">
                <dt>{t('ctr.backPay')}</dt>
                <dd>{m(n.exposure)}</dd>
              </div>
            )}
          </dl>
          <div className="mt-4">
            {requested ? (
              <Badge tone="success" icon="check">
                {t('ctr.requested')}
              </Badge>
            ) : risk.level === 'low' ? (
              <span className="text-sm text-slate-600">{t('ctr.noAction')}</span>
            ) : (
              <Button variant={risk.level === 'high' ? 'primary' : 'secondary'} onClick={() => setConfirming(true)}>
                {t('ctr.convert')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {confirming && (
        <Modal
          title={t('ctr.modalTitle', { name: k.name })}
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {t('pebl.notNow')}
              </Button>
              <Button
                onClick={() => {
                  dispatch({ type: 'requestConversion', contractorId: k.id })
                  setConfirming(false)
                  toast(t('ctr.requestedToast', { name: k.name }))
                }}
              >
                {t('ctr.request')}
              </Button>
            </>
          }
        >
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>{t('ctr.s1', { amount: m(k.monthlyFee) })}</li>
            <li>{t('ctr.s2')}</li>
            <li>{t('ctr.s3', { name: k.name.split(' ')[0] })}</li>
            <li>{t('ctr.s4')}</li>
          </ol>
          <p className="mt-4 text-xs text-slate-500">{t('ctr.nothing')}</p>
        </Modal>
      )}
    </Card>
  )
}
