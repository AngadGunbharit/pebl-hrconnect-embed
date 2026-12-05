import { useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { CostBreakdown, PeblFrame, SpecialistButton } from '../../components/pebl'
import { Button } from '../../components/ui'
import { countryConfig, type CountryCode } from '../../config/flags'
import { hasEntity } from '../../data/company'
import { countries } from '../../data/countries'
import { candidate } from '../../data/people'
import { HIRE_PERSON_ID } from '../people/workforce'
import { CompensationStep, ReviewStep, RoleStep, TermsStep } from './steps'
import { initialTermValue, validateStep, type HireForm } from './validate'

const STEPS = ['Role & start date', 'Compensation', 'Country terms & eligibility', 'Review & submit']

export function HireFlowPage() {
  const { country: param } = useParams()
  const code = param?.toUpperCase() as CountryCode
  const [params] = useSearchParams()
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<HireForm>(() => initialForm(code, state.hire, params))

  const config = countryConfig[code]
  if (!config || hasEntity(code) || config.mode !== 'self_serve') return <Navigate to="/people/new" replace />

  const errors = validateStep(step, form, code, state.now)
  const errorCount = Object.keys(errors).length
  const update = (patch: Partial<HireForm>) => setForm((f) => ({ ...f, ...patch }))

  const submit = () => {
    dispatch({ type: 'saveDraft', hire: { id: HIRE_PERSON_ID, country: code, ...form } })
    navigate(state.activated ? '/hire/approval' : '/hire/activate')
  }

  return (
    <PeblFrame
      title={`New hire in ${countries[code].name}`}
      subtitle="Pre-filled from HRConnect. Pebl checks every term against local law as you go."
      aside={<SpecialistButton />}
    >
      <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => setStep(i)}
              aria-current={i === step ? 'step' : undefined}
              className="w-full cursor-pointer text-left disabled:cursor-default"
            >
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-brand-600' : 'bg-slate-200'}`} />
              <div className={`mt-2 flex items-center gap-1.5 text-sm ${i === step ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                {i < step ? <Icon name="check" className="h-4 w-4 text-brand-700" /> : <span className="text-xs">{i + 1}.</span>}
                {label}
              </div>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-5 gap-8">
        <div className="col-span-3">
          {step === 0 && <RoleStep form={form} update={update} errors={errors} country={code} />}
          {step === 1 && <CompensationStep form={form} update={update} errors={errors} country={code} />}
          {step === 2 && <TermsStep form={form} update={update} errors={errors} country={code} />}
          {step === 3 && <ReviewStep form={form} country={code} goTo={setStep} update={update} />}
        </div>
        <aside className="col-span-2">
          <div className="sticky top-0 rounded-theme border border-slate-200 bg-slate-50 p-5">
            <CostBreakdown country={code} salary={form.salary} includePopularBenefit={form.includePopularBenefit} compact />
          </div>
        </aside>
      </div>

      <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
        <Button variant="secondary" icon="arrowLeft" onClick={() => (step === 0 ? navigate(`/quote/${code}`) : setStep(step - 1))}>
          Back
        </Button>
        <div className="flex items-center gap-4">
          {errorCount > 0 && (
            <span className="flex items-center gap-1.5 text-sm text-red-700" role="status">
              <Icon name="alert" className="h-4 w-4" />
              {errorCount === 1 ? '1 thing to fix before you continue' : `${errorCount} things to fix before you continue`}
            </span>
          )}
          {step < 3 ? (
            <Button disabled={errorCount > 0} iconRight="arrowRight" onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          ) : (
            <Button iconRight="arrowRight" onClick={submit}>
              Submit for approval
            </Button>
          )}
        </div>
      </div>
    </PeblFrame>
  )
}

function initialForm(code: CountryCode, existing: ReturnType<typeof useStore>['state']['hire'], params: URLSearchParams): HireForm {
  if (existing && existing.status === 'draft' && existing.country === code) {
    const { firstName, lastName, personalEmail, title, department, managerId, city, startDate, salary, includePopularBenefit, terms } = existing
    return { firstName, lastName, personalEmail, title, department, managerId, city, startDate, salary, includePopularBenefit, terms }
  }
  const terms: HireForm['terms'] = {}
  for (const f of countryConfig[code]?.fields ?? []) terms[f.id] = initialTermValue(f)
  // Carried over from the instant answer, so Priya doesn't answer twice.
  if (params.get('rtw') && 'rightToWork' in terms) terms.rightToWork = params.get('rtw')!
  return {
    firstName: candidate.firstName,
    lastName: candidate.lastName,
    personalEmail: candidate.personalEmail,
    title: candidate.title,
    department: candidate.department,
    managerId: candidate.managerId,
    city: candidate.city,
    startDate: candidate.startDate,
    salary: Number(params.get('salary')) || candidate.salary,
    includePopularBenefit: params.get('benefit') === '1',
    terms,
  }
}
