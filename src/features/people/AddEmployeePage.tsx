import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useFlags, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { SelectField, TextField } from '../../components/form'
import { Button, ButtonLink, Callout, Card, PageHeader, PoweredByPebl } from '../../components/ui'
import { countryConfig, type CountryCode } from '../../config/flags'
import { ceoMessage, company, hasEntity } from '../../data/company'
import { countries, workCountries } from '../../data/countries'
import { candidate, findPerson, people } from '../../data/people'
import { assessFeasibility } from '../quote/feasibility'
import { FeasibilityCard, formatEarliest } from '../quote/FeasibilityCard'
import { t, tr } from '../../i18n'
import { formatNumber } from '../../lib/money'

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
        <Icon name="arrowLeft" className="h-4 w-4" /> {t('nav.people')}
      </Link>
      <PageHeader title={t('add.title')} subtitle={t('add.subtitle')} />
      {params.get('from') === 'request' && (
        <p className="mb-4 flex items-center gap-2 rounded-theme bg-slate-100 px-4 py-3 text-sm text-slate-700">
          <Icon name="briefcase" className="h-4 w-4 shrink-0 text-slate-500" />
          {t('add.fromRequest', { name: findPerson(ceoMessage.fromId)?.name ?? '' })}
        </p>
      )}

      <Card className="p-6">
        <div className="grid grid-cols-2 gap-4">
          <TextField id="first" label={t('hire.firstName')} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          <TextField id="last" label={t('hire.lastName')} value={lastName} onChange={(e) => setLastName(e.target.value)} />
          <TextField id="title" label={t('hire.jobTitle')} value={title} onChange={(e) => setTitle(e.target.value)} />
          <SelectField
            id="country"
            label={t('add.country')}
            value={country}
            onChange={(e) => setCountry(e.target.value as CountryCode)}
            hint={t('add.countryHint')}
          >
            <option value="">{t('add.selectCountry')}</option>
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
                toast(t('add.added', { name: `${firstName} ${lastName}`, company: company.name }))
                navigate('/people')
              }}
            />
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        {t('add.entitiesFoot', {
          company: company.name,
          countries: company.entities.map((c) => countries[c].name).join(t('add.and')),
          shown: people.length,
          total: formatNumber(company.headcount),
        })}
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
          {t('add.haveEntity', { country: name })}
        </p>
        <Button onClick={onEntityContinue} iconRight="arrowRight">
          {t('common.continue')}
        </Button>
      </div>
    )
  }

  if (!flags.eor_hiring) {
    return (
      <Callout
        tone="warning"
        title={t('add.noEntity', { country: name })}
        action={
          <ButtonLink to="/settings" variant="secondary">
            {t('add.openSettings')}
          </ButtonLink>
        }
      >
        {t('add.eorOff', { company: company.name })}
      </Callout>
    )
  }

  if (countryConfig[country].mode === 'assisted') {
    return (
      <div className="rounded-theme border border-brand-200 bg-brand-50 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="font-semibold text-slate-900">{t('add.assistedTitle', { country: name })}</div>
            <p className="mt-1 text-sm text-slate-700">
              {t('add.assistedBody')}
            </p>
          </div>
          <PoweredByPebl />
        </div>
        <div className="mt-4">
          <AssistedFeasibility country={country} />
        </div>
        <div className="mt-4">
          <SpecialistButton label={t('add.requestSpecialist')} variant="primary" />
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
              {t('add.bannerTitle', { country: name })}
            </div>
            <p className="mt-1 text-sm text-slate-700">
              {t('add.bannerBody')}
            </p>
          </div>
        </div>
        <PoweredByPebl />
      </div>
      <div className="mt-4 flex gap-2 pl-8">
        <ButtonLink to={`/quote/${country}`} iconRight="arrowRight">
          {t('add.bannerCta')}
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
        {tr('hire.earliestStart', { date: <span className="font-semibold">{formatEarliest(f.earliest)}</span> })}
      </p>
    </FeasibilityCard>
  )
}
