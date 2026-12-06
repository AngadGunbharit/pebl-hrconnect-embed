import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { CostBreakdown, PeblFrame, SpecialistButton } from '../../components/pebl'
import { SelectField, TextField } from '../../components/form'
import { Button, ButtonLink, Card, EstimateTag } from '../../components/ui'
import { countryConfig, type CountryCode } from '../../config/flags'
import { hasEntity } from '../../data/company'
import { countries } from '../../data/countries'
import { candidate } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { assessFeasibility, SPONSORSHIP_WEEKS } from './feasibility'
import { FeasibilityCard, formatEarliest } from './FeasibilityCard'
import { ShareEstimateModal } from './ShareEstimateModal'

export function QuotePage() {
  const { country: param } = useParams()
  const code = param?.toUpperCase() as CountryCode
  const { state } = useStore()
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
  })
  const sponsor = rightToWork === 'sponsor'

  return (
    <>
      <PeblFrame
        title={`Hiring in ${c.name}: your answer`}
        subtitle="No account, no sales call, nothing to sign. Change the salary and everything updates."
        aside={<SpecialistButton />}
      >
        <div className="grid grid-cols-5 gap-8">
          <div className="col-span-3 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <TextField id="role" label="Role" value={candidate.title} readOnly hint={`${candidate.city}, ${c.name}`} />
              <TextField
                id="salary"
                label="Annual base salary"
                type="number"
                min={0}
                step={1000}
                value={salary || ''}
                onChange={(e) => setSalary(Number(e.target.value))}
                prefix={c.currency === 'EUR' ? '€' : undefined}
                suffix={`${c.currency} / year`}
                hint={
                  <>
                    Market median {formatMoney(market.median, c.currency)} / year <EstimateTag className="ml-1" />
                  </>
                }
              />
            </div>
            {rtwField?.kind === 'select' && (
              <SelectField
                id="rtw"
                label={`${candidate.firstName}'s right to work in ${c.name}`}
                hint="Changes the feasibility and the earliest start."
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
                  className="h-4 w-4 cursor-pointer accent-[var(--brand-700)]"
                />
                <span>
                  Add {c.popularBenefit.label.toLowerCase()} ({formatMoney(c.popularBenefit.monthly, c.currency)} a month){' '}
                  <span className="text-slate-500">· {c.popularBenefit.adoption} offer it</span>
                </span>
              </label>
            )}
          </div>

          <div className="col-span-2 space-y-4">
            <FeasibilityCard f={f} />
            <Card className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon name="calendar" className="h-4 w-4 text-brand-700" /> Earliest start
              </div>
              <div className="mt-2 text-xl font-semibold text-slate-900">{formatEarliest(f.earliest)}</div>
              <p className={`mt-1 flex items-start gap-1.5 text-sm ${f.meetsRequest ? 'text-emerald-800' : 'text-amber-900'}`}>
                <Icon name={f.meetsRequest ? 'check' : 'alert'} className="mt-0.5 h-4 w-4 shrink-0" />
                {f.meetsRequest ? (
                  `Yes: ${formatDate(requested)} works if you submit today.`
                ) : (
                  <span>
                    <span className="line-through">{formatDate(requested)}</span> is no longer possible.{' '}
                    {sponsor ? 'Tell your CEO: late March at the earliest.' : `${formatDate(f.earliest.from)} is the earliest.`}
                  </span>
                )}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {sponsor
                  ? `About ${config.earliestStartBusinessDays} business days, plus ${SPONSORSHIP_WEEKS.min} to ${SPONSORSHIP_WEEKS.max} weeks for the work permit.`
                  : `About ${config.earliestStartBusinessDays} business days from submission.`}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Icon name="shield" className="h-4 w-4 text-brand-700" /> What {c.name} law requires
              </div>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {c.mustKnows.map((m) => (
                  <li key={m} className="flex gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {m}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">Illustrative for this demo. Not legal advice.</p>
            </Card>

            <Card className="border-brand-200 bg-brand-50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-900">
                <Icon name="lightbulb" className="h-4 w-4" /> What similar companies do
              </div>
              <p className="mt-2 text-sm text-slate-800">{c.recommendation}</p>
            </Card>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          <Button variant="secondary" icon="share" onClick={() => setSharing(true)}>
            {state.estimateSharedWith ? 'Shared with Finance' : 'Share estimate'}
          </Button>
          <ButtonLink to={`/hire/${code}?salary=${salary}${benefit ? '&benefit=1' : ''}${rightToWork !== 'citizen' ? `&rtw=${rightToWork}` : ''}`} iconRight="arrowRight">
            Start the hire
          </ButtonLink>
        </div>
      </PeblFrame>

      {sharing && (
        <ShareEstimateModal country={code} salary={salary} includePopularBenefit={benefit} onClose={() => setSharing(false)} />
      )}
    </>
  )
}
