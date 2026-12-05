import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFlags, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { SelectField, TextField } from '../../components/form'
import { Button, ButtonLink, Callout, Card, PageHeader, PoweredByPebl } from '../../components/ui'
import { countryConfig, type CountryCode } from '../../config/flags'
import { company, hasEntity } from '../../data/company'
import { countries, workCountries } from '../../data/countries'
import { candidate, people } from '../../data/people'
import { assessFeasibility } from '../quote/feasibility'
import { FeasibilityCard, formatEarliest } from '../quote/FeasibilityCard'

export function AddEmployeePage() {
  const [params] = useSearchParams()
  const initial = (params.get('country') as CountryCode | null) ?? ''
  const [country, setCountry] = useState<CountryCode | ''>(initial)
  const [firstName, setFirstName] = useState(candidate.firstName)
  const [lastName, setLastName] = useState(candidate.lastName)
  const [title, setTitle] = useState(candidate.title)
  const navigate = useNavigate()
  const toast = useToast()

  return (
    <div className="max-w-3xl">
      <Link to="/people" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> People
      </Link>
      <PageHeader title="Add employee" subtitle="Start with the basics. HRConnect tells you what's possible in each country." />

      <Card className="p-6">
        <div className="grid grid-cols-2 gap-4">
          <TextField id="first" label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <TextField id="last" label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          <TextField id="title" label="Job title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <SelectField
            id="country"
            label="Work country"
            value={country}
            onChange={(e) => setCountry(e.target.value as CountryCode)}
            hint="Where the employee will live and work."
          >
            <option value="">Select a country</option>
            {workCountries.map((c) => (
              <option key={c} value={c}>
                {countries[c].name}
              </option>
            ))}
          </SelectField>
        </div>

        {country && (
          <div className="mt-6">
            <CountryOutcome
              country={country}
              onEntityContinue={() => {
                toast(`${firstName} ${lastName} added to ${company.name}. (Demo: the standard HRConnect flow continues here.)`)
                navigate('/people')
              }}
            />
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        {company.name} has entities in {company.entities.map((c) => countries[c].name).join(' and ')}. {people.length} of{' '}
        {company.headcount} people shown in this demo.
      </p>
    </div>
  )
}

function CountryOutcome({ country, onEntityContinue }: { country: CountryCode; onEntityContinue: () => void }) {
  const flags = useFlags()
  const name = countries[country].name

  if (hasEntity(country)) {
    return (
      <div className="flex items-center justify-between rounded-theme bg-slate-50 p-4">
        <p className="text-sm text-slate-700">
          <Icon name="building" className="mr-1.5 inline h-4 w-4 align-[-3px]" />
          You have an entity in {name}. Continue with your usual HRConnect onboarding.
        </p>
        <Button onClick={onEntityContinue} iconRight="arrowRight">
          Continue
        </Button>
      </div>
    )
  }

  if (!flags.eor_hiring) {
    return (
      <Callout
        tone="warning"
        title={`You don't have an entity in ${name}.`}
        action={
          <ButtonLink to="/settings" variant="secondary">
            Open Settings
          </ButtonLink>
        }
      >
        International hiring is turned off for {company.name}. An admin can turn it on in Settings → Entitlements.
      </Callout>
    )
  }

  if (countryConfig[country].mode === 'assisted') {
    return (
      <div className="rounded-theme border border-brand-200 bg-brand-50 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-semibold text-slate-900">You don't have an entity in {name}. Pebl can hire for you.</div>
            <p className="mt-1 text-sm text-slate-700">
              A Pebl specialist completes this hire. Expect 5 to 7 business days.
            </p>
          </div>
          <PoweredByPebl />
        </div>
        <div className="mt-4">
          <AssistedFeasibility country={country} />
        </div>
        <div className="mt-4">
          <SpecialistButton label="Request a specialist" variant="primary" />
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-theme border border-brand-200 bg-brand-50 p-5" role="status">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <Icon name="globe" className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <div>
            <div className="font-semibold text-slate-900">
              You don't have an entity in {name}. Hire through Pebl.
            </div>
            <p className="mt-1 text-sm text-slate-700">
              See cost and timeline instantly. No account, no sales call, nothing to sign yet.
            </p>
          </div>
        </div>
        <PoweredByPebl />
      </div>
      <div className="mt-4 flex gap-2 pl-8">
        <ButtonLink to={`/quote/${country}`} iconRight="arrowRight">
          See cost and timeline
        </ButtonLink>
      </div>
    </div>
  )
}

function AssistedFeasibility({ country }: { country: CountryCode }) {
  const { state } = useStore()
  const f = assessFeasibility(country, { now: state.now })
  return (
    <FeasibilityCard f={f} showSpecialist={false}>
      <p className="mt-3 text-sm text-slate-800">
        Earliest start: <span className="font-semibold">{formatEarliest(f.earliest)}</span>.
      </p>
    </FeasibilityCard>
  )
}
