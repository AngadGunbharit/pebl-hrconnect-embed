import { configExtras, useFlags, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { SelectField, TextField } from '../../components/form'
import { Button, Callout, EstimateTag, FutureTag, SharedTag } from '../../components/ui'
import { countryConfig, customer, type CountryCode, type FieldSchema } from '../../config/flags'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson, people } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { assessFeasibility } from '../quote/feasibility'
import { FeasibilityCard, formatEarliest } from '../quote/FeasibilityCard'
import { approvalChain } from '../tracker/status'
import { earliestStart, effectiveField, type Errors, type HireForm } from './validate'
import { t, tr } from '../../i18n'

interface StepProps {
  form: HireForm
  update: (patch: Partial<HireForm>) => void
  errors: Errors
  country: CountryCode
}


// ── Step 1 · Role & start date ───────────────────────────────

export function RoleStep({ form, update, errors, country }: StepProps) {
  const { state } = useStore()
  const c = countries[country]
  const earliest = earliestStart(country, state.now)
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <TextField id="firstName" label={t('hire.firstName')} value={form.firstName} error={errors.firstName} onChange={(e) => update({ firstName: e.target.value })} />
        <TextField id="lastName" label={t('hire.lastName')} value={form.lastName} error={errors.lastName} onChange={(e) => update({ lastName: e.target.value })} />
      </div>
      <TextField
        id="personalEmail"
        label={t('hire.personalEmail')}
        type="email"
        value={form.personalEmail}
        error={errors.personalEmail}
        hint={t('hire.personalEmailHint')}
        onChange={(e) => update({ personalEmail: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField id="title" label={t('hire.jobTitle')} source={t('hire.fromHRConnect')} value={form.title} error={errors.title} onChange={(e) => update({ title: e.target.value })} />
        <SelectField id="department" label={t('hire.department')} source={t('hire.fromHRConnect')} value={form.department} onChange={(e) => update({ department: e.target.value })}>
          {company.departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </SelectField>
        <SelectField id="manager" label={t('hire.manager')} source={t('hire.fromHRConnect')} value={form.managerId} onChange={(e) => update({ managerId: e.target.value })}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.title}
            </option>
          ))}
        </SelectField>
        <SelectField id="city" label={t('hire.workCity')} value={form.city} onChange={(e) => update({ city: e.target.value })}>
          {c.cities.map((city) => (
            <option key={city}>{city}</option>
          ))}
        </SelectField>
      </div>
      <TextField
        id="startDate"
        label={t('hire.startDate')}
        type="date"
        min={earliest}
        value={form.startDate}
        error={errors.startDate}
        hint={t('hire.earliestHint', { date: formatDate(earliest) })}
        onChange={(e) => update({ startDate: e.target.value })}
      />
    </div>
  )
}

// ── Step 2 · Compensation ────────────────────────────────────

export function CompensationStep({ form, update, errors, country }: StepProps) {
  const flags = useFlags()
  const c = countries[country]
  const market = c.market
  const vsMedian = market ? Math.round(((form.salary - market.median) / market.median) * 100) : 0
  const suggested = market ? Math.round(market.p25 / 1000) * 1000 + 3000 : 0

  return (
    <div className="space-y-5">
      <TextField
        id="salary"
        label={t('hire.salary')}
        type="number"
        min={0}
        step={1000}
        value={form.salary || ''}
        error={errors.salary}
        prefix={c.currency === 'EUR' ? '€' : undefined}
        suffix={t('hire.perYearSuffix', { currency: c.currency })}
        hint={c.instalments !== 12 ? t('hire.instalmentsHint', { n: c.instalments, amount: formatMoney(Math.round(form.salary / c.instalments), c.currency), country: c.name }) : undefined}
        onChange={(e) => update({ salary: Number(e.target.value) })}
      />

      {flags.market_insights && market && !errors.salary && vsMedian <= -5 && (
        <Callout
          tone="warning"
          icon="lightbulb"
          title={
            <>
              {t('hire.belowMedianTitle', { pct: Math.abs(vsMedian), city: market.city })} <FutureTag release="M4" />
            </>
          }
          action={
            <Button variant="secondary" onClick={() => update({ salary: suggested })}>
              {t('hire.useAmount', { amount: formatMoney(suggested, c.currency) })}
            </Button>
          }
        >
          {tr('hire.belowMedianBody', {
            role: market.role,
            median: formatMoney(market.median, c.currency),
            tag: <EstimateTag />,
            suggested: formatMoney(suggested, c.currency),
          })}
        </Callout>
      )}

      {c.popularBenefit && (
        <fieldset className="rounded-theme border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-800">{t('hire.benefits')}</legend>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={form.includePopularBenefit}
              onChange={(e) => update({ includePopularBenefit: e.target.checked })}
              className="mt-0.5 h-4 w-4 cursor-pointer accent-brand-700"
            />
            <span>
              <span className="font-medium text-slate-900">{c.popularBenefit.label}</span>{' '}
              <span className="text-slate-600">
                · {t('hire.aMonth', { amount: formatMoney(c.popularBenefit.monthly, c.currency) })} <EstimateTag />
              </span>
              <span className="mt-0.5 block text-slate-600">
                {flags.market_insights ? t('hire.recommendedAdoption', { adoption: c.popularBenefit.adoption }) : t('hire.optional')}
              </span>
            </span>
          </label>
        </fieldset>
      )}
    </div>
  )
}

// ── Step 3 · Country terms & eligibility (schema-driven) ─────

export function TermsStep({ form, update, errors, country }: StepProps) {
  const cfg = countryConfig[country]
  const c = countries[country]
  const setTerm = (id: string, value: string | number) => update({ terms: { ...form.terms, [id]: value } })

  return (
    <div className="space-y-5">
      <p className="flex items-start gap-2 text-sm text-slate-600">
        <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        {t('hire.termsIntro', { country: c.name })}
      </p>
      {cfg.fields.map((raw) => {
        const field = effectiveField(raw, country, form.title)
        return <SchemaField key={field.id} field={field} value={form.terms[field.id]} error={errors[field.id]} onChange={(v) => setTerm(field.id, v)} />
      })}
      <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {t('hire.termsFoot', { id: cfg.contractTemplateId ?? '' })} <SharedTag />
      </p>
    </div>
  )
}

function SchemaField({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldSchema
  value: string | number | undefined
  error?: string
  onChange: (v: string | number) => void
}) {
  if (field.kind === 'select') {
    const selected = field.options.find((o) => o.value === value)
    return (
      <div className="space-y-2">
        <SelectField id={field.id} label={field.label} hint={selected?.note ?? field.help} value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        {selected?.warning && <Callout tone="warning" title={selected.warning} />}
      </div>
    )
  }

  const policy = field.policyDefault ? customer.policyDefaults[field.policyDefault] : undefined
  const fromPolicy = policy !== undefined && Number(value) === policy
  return (
    <TextField
      id={field.id}
      label={field.label}
      type="number"
      value={value ?? ''}
      error={error}
      suffix={field.unit}
      source={fromPolicy ? t('hire.fromPolicy') : undefined}
      hint={field.help}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
    />
  )
}

// ── Step 4 · Review & submit ─────────────────────────────────

export function ReviewStep({
  form,
  country,
  goTo,
  update,
}: {
  form: HireForm
  country: CountryCode
  goTo: (step: number) => void
  update: (patch: Partial<HireForm>) => void
}) {
  const { state } = useStore()
  const flags = useFlags()
  const f = assessFeasibility(country, {
    now: state.now,
    salary: form.salary,
    title: form.title,
    probationDays: Number(form.terms.probationDays),
    rightToWork: String(form.terms.rightToWork ?? ''),
    requestedStart: form.startDate,
    firstName: form.firstName,
    marketInsights: flags.market_insights,
  })
  const startTooSoon = f.meetsRequest === false
  const cfg = countryConfig[country]
  const c = countries[country]
  const { rule, approvers } = approvalChain(
    { country, salary: form.salary, includePopularBenefit: form.includePopularBenefit, department: form.department },
    configExtras(state).steps,
  )

  const term = (id: string) => {
    const f = cfg.fields.find((x) => x.id === id)
    const v = form.terms[id]
    if (!f) return String(v)
    if (f.kind === 'select') return f.options.find((o) => o.value === v)?.label ?? String(v)
    return `${v} ${f.unit}`
  }

  return (
    <div className="space-y-5">
      <FeasibilityCard f={f}>
        <p className="mt-3 flex items-start gap-2 text-sm text-slate-800">
          <Icon name="calendar" className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
          <span>
            {tr('hire.earliestStart', { date: <span className="font-semibold">{formatEarliest(f.earliest)}</span> })}
            {startTooSoon && (
              <>
                {' '}
                <span className="font-semibold text-amber-900">{t('hire.startNoLonger', { date: formatDate(form.startDate) })}</span>
              </>
            )}
          </span>
        </p>
        {startTooSoon && (
          <div className="mt-3">
            <Button variant="secondary" icon="calendar" onClick={() => update({ startDate: f.earliest.from })}>
              {t('hire.useEarliest', { date: formatDate(f.earliest.from) })}
            </Button>
          </div>
        )}
      </FeasibilityCard>
      <Section title={t('hire.section.role')} onEdit={() => goTo(0)}>
        <Item label={t('hire.employee')} value={`${form.firstName} ${form.lastName} · ${form.personalEmail}`} />
        <Item label={t('hire.role')} value={`${form.title}, ${form.department}`} />
        <Item label={t('hire.manager')} value={findPerson(form.managerId)?.name ?? ''} />
        <Item label={t('hire.location')} value={`${form.city}, ${c.name}`} />
        <Item label={t('hire.startDate')} value={formatDate(form.startDate)} />
      </Section>
      <Section title={t('hire.section.comp')} onEdit={() => goTo(1)}>
        <Item
          label={t('hire.salary')}
          value={
            <>
              {formatMoney(form.salary, c.currency)} <EstimateTag />
            </>
          }
        />
        {form.includePopularBenefit && c.popularBenefit && <Item label={t('hire.benefits')} value={c.popularBenefit.label} />}
      </Section>
      <Section title={t('hire.section.terms')} onEdit={() => goTo(2)}>
        {cfg.fields.map((f) => (
          <Item key={f.id} label={f.label} value={term(f.id)} />
        ))}
      </Section>

      <div className="rounded-theme border border-brand-200 bg-brand-50 p-4 text-sm">
        <div className="flex items-center gap-2 font-semibold text-brand-900">
          <Icon name="users" className="h-4 w-4" /> {t('hire.chainApplies')}
        </div>
        {rule ? (
          <p className="mt-1 text-slate-800">
            {t('hire.goesTo', {
              rule: rule.description,
              chain: approvers.map((a) => `${findPerson(a.personId)?.name} (${a.role})`).join(t('hire.then')),
            })}
          </p>
        ) : (
          <p className="mt-1 text-slate-800">{t('hire.noRule')}</p>
        )}
      </div>
    </div>
  )
}

function Section({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-theme border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <button type="button" onClick={onEdit} className="cursor-pointer text-sm font-medium text-brand-700 hover:underline">
          {t('common.edit')}
        </button>
      </div>
      <dl className="divide-y divide-slate-100 px-4">{children}</dl>
    </section>
  )
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-2 text-sm">
      <dt className="w-44 shrink-0 text-slate-600">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  )
}
