import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useFlags, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { CostBreakdown, PeblFrame, SpecialistButton } from '../../components/pebl'
import { SelectField, TextField } from '../../components/form'
import { Button, ButtonLink, Card, EstimateTag, FutureTag, SharedTag } from '../../components/ui'
import { countryConfig, type CountryCode } from '../../config/flags'
import { hasEntity } from '../../data/company'
import { countries } from '../../data/countries'
import { candidate, findPerson } from '../../data/people'
import { formatDate, formatTime } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { assessFeasibility, SPONSORSHIP_WEEKS } from './feasibility'
import { FeasibilityCard, formatEarliest } from './FeasibilityCard'
import { ShareEstimateModal } from './ShareEstimateModal'
import { intlLocale, t, tr } from '../../i18n'

export function QuotePage() {
  const { country: param } = useParams()
  const code = param?.toUpperCase() as CountryCode
  const { state } = useStore()
  const insights = useFlags().market_insights
  const c = countries[code]
  const config = countryConfig[code]
  const [salary, setSalary] = useState<number>(code === candidate.country ? candidate.salary : c?.market?.median ?? 50_000)
  const [benefit, setBenefit] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [params] = useSearchParams()
  const [rightToWork, setRightToWork] = useState(params.get('rtw') ?? 'citizen')

  if (!c || hasEntity(code) || config.mode !== 'self_serve') return <Navigate to={`/people/new?country=${code ?? ''}`} replace />

  const requested = candidate.startDate
  const market = c.market!
  const rtwField = config.fields.find((f) => f.id === 'rightToWork')
  const f = assessFeasibility(code, {
    now: state.now,
    salary,
    title: candidate.title,
    rightToWork,
    requestedStart: requested,
    firstName: candidate.firstName,
    marketInsights: insights,
  })
  const sponsor = rightToWork === 'sponsor'

  return (
    <>
      <PeblFrame
        title={t('quote.title', { country: c.name })}
        subtitle={t('quote.subtitle')}
        aside={<SpecialistButton />}
      >
        <div className="grid grid-cols-5 gap-8">
          <div className="col-span-3 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <TextField id="role" label={t('hire.role')} value={candidate.title} readOnly hint={`${candidate.city}, ${c.name}`} />
              <TextField
                id="salary"
                label={t('hire.salary')}
                type="number"
                min={0}
                step={1000}
                value={salary || ''}
                onChange={(e) => setSalary(Number(e.target.value))}
                prefix={c.currency === 'EUR' ? '€' : undefined}
                suffix={t('hire.perYearSuffix', { currency: c.currency })}
                hint={
                  insights ? (
                    <>
                      {t('quote.marketMedian', { amount: formatMoney(market.median, c.currency) })} <EstimateTag className="ml-1" /> <FutureTag release="M4" />
                    </>
                  ) : undefined
                }
              />
            </div>
            {rtwField?.kind === 'select' && (
              <SelectField
                id="rtw"
                label={t('quote.rtwLabel', { name: candidate.firstName, country: c.name })}
                hint={t('quote.rtwHint')}
                value={rightToWork}
                onChange={(e) => setRightToWork(e.target.value)}
              >
                {rtwField.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            )}
            <CostBreakdown country={code} salary={salary} includePopularBenefit={benefit} />
            {c.popularBenefit && (
              <label className="flex cursor-pointer items-center gap-3 rounded-theme border border-slate-200 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={benefit}
                  onChange={(e) => setBenefit(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-brand-700"
                />
                <span>
                  {t('quote.addBenefit', { benefit: c.popularBenefit.label.toLocaleLowerCase(intlLocale()), amount: formatMoney(c.popularBenefit.monthly, c.currency) })}{' '}
                  {insights && <span className="text-slate-500">{t('quote.adoptionOffer', { adoption: c.popularBenefit.adoption })}</span>}
                </span>
              </label>
            )}
          </div>

          <div className="col-span-2 space-y-4">
            <FeasibilityCard f={f} />
            <Card className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon name="calendar" className="h-4 w-4 text-brand-700" /> {t('quote.earliestStart')}
              </div>
              <div className="mt-2 text-xl font-semibold text-slate-900">{formatEarliest(f.earliest)}</div>
              <p className={`mt-1 flex items-start gap-1.5 text-sm ${f.meetsRequest ? 'text-emerald-800' : 'text-amber-900'}`}>
                <Icon name={f.meetsRequest ? 'check' : 'alert'} className="mt-0.5 h-4 w-4 shrink-0" />
                {f.meetsRequest ? (
                  t('quote.yesWorks', { date: formatDate(requested) })
                ) : (
                  <span>
                    {tr('quote.noLonger', { date: <span className="line-through">{formatDate(requested)}</span> })}{' '}
                    {sponsor ? t('quote.tellCeo') : t('quote.isEarliest', { date: formatDate(f.earliest.from) })}
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {sponsor
                  ? t('quote.leadSponsor', { days: config.earliestStartBusinessDays ?? 10, ...SPONSORSHIP_WEEKS })
                  : t('quote.lead', { days: config.earliestStartBusinessDays ?? 10 })}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon name="shield" className="h-4 w-4 text-brand-700" /> {t('quote.lawRequires', { country: c.name })}
                <SharedTag className="ml-auto" />
              </div>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {c.mustKnows.map((m) => (
                  <li key={m} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {m}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">{t('quote.notLegal')}</p>
            </Card>

            {insights && (
              <Card className="border-brand-200 bg-brand-50 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-brand-900">
                  <Icon name="lightbulb" className="h-4 w-4" /> {t('quote.similar')} <FutureTag release="M4" />
                </div>
                <p className="mt-2 text-sm text-slate-800">{c.recommendation}</p>
              </Card>
            )}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          <div className="flex items-center gap-3">
            <Button variant="secondary" icon="share" onClick={() => setSharing(true)}>
              {state.sharedEstimate ? t('quote.shared') : t('quote.share')}
            </Button>
            {state.sharedEstimate && <SharedSnapshot />}
          </div>
          <ButtonLink to={`/hire/${code}?salary=${salary}${benefit ? '&benefit=1' : ''}${rightToWork !== 'citizen' ? `&rtw=${rightToWork}` : ''}`} iconRight="arrowRight">
            {t('quote.start')}
          </ButtonLink>
        </div>
      </PeblFrame>

      {sharing && (
        <ShareEstimateModal country={code} salary={salary} includePopularBenefit={benefit} onClose={() => setSharing(false)} />
      )}
    </>
  )
}

/** What Finance received: the snapshot as quoted, even if the salary here changes afterwards. */
function SharedSnapshot() {
  const { state } = useStore()
  const q = state.sharedEstimate!
  const who = findPerson(q.sharedWith)?.name.split(' ')[0] ?? ''
  return (
    <span className="text-xs text-slate-600">
      {t('quote.snapshot', {
        name: who,
        monthly: formatMoney(q.monthlyTotal, q.currency),
        salary: formatMoney(q.salary, q.currency),
        time: formatTime(q.sharedAt),
      })}{' '}
      <EstimateTag />
    </span>
  )
}
