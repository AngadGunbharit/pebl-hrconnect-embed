import { useFlags, useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { SelectField, TextField } from '../../components/form'
import { Button, Callout, EstimateTag } from '../../components/ui'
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

interface StepProps {
  form: HireForm
  update: (patch: Partial<HireForm>) => void
  errors: Errors
  country: CountryCode
}

const FROM_HRCONNECT = 'From HRConnect'

// ── Step 1 · Role & start date ───────────────────────────────

export function RoleStep({ form, update, errors, country }: StepProps) {
  const { state } = useStore()
  const c = countries[country]
  const earliest = earliestStart(country, state.now)
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <TextField id="firstName" label="First name" value={form.firstName} error={errors.firstName} onChange={(e) => update({ firstName: e.target.value })} />
        <TextField id="lastName" label="Last name" value={form.lastName} error={errors.lastName} onChange={(e) => update({ lastName: e.target.value })} />
      </div>
      <TextField
        id="personalEmail"
        label="Personal email"
        type="email"
        value={form.personalEmail}
        error={errors.personalEmail}
        hint="Pebl sends the contract and welcome pack here."
        onChange={(e) => update({ personalEmail: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField id="title" label="Job title" source={FROM_HRCONNECT} value={form.title} error={errors.title} onChange={(e) => update({ title: e.target.value })} />
        <SelectField id="department" label="Department" source={FROM_HRCONNECT} value={form.department} onChange={(e) => update({ department: e.target.value })}>
          {company.departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </SelectField>
        <SelectField id="manager" label="Manager" source={FROM_HRCONNECT} value={form.managerId} onChange={(e) => update({ managerId: e.target.value })}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.title}
            </option>
          ))}
        </SelectField>
        <SelectField id="city" label="Work city" value={form.city} onChange={(e) => update({ city: e.target.value })}>
          {c.cities.map((city) => (
            <option key={city}>{city}</option>
          ))}
        </SelectField>
      </div>
      <TextField
        id="startDate"
        label="Start date"
        type="date"
        min={earliest}
        value={form.startDate}
        error={errors.startDate}
        hint={`Earliest possible: ${formatDate(earliest)}.`}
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
        label="Annual base salary"
        type="number"
        min={0}
        step={1000}
        value={form.salary || ''}
        error={errors.salary}
        prefix={c.currency === 'EUR' ? '€' : undefined}
        suffix={`${c.currency} / year`}
        hint={c.instalments !== 12 ? `Paid in ${c.instalments} instalments of ${formatMoney(Math.round(form.salary / c.instalments), c.currency)}, as ${c.name} law requires.` : undefined}
        onChange={(e) => update({ salary: Number(e.target.value) })}
      />

      {flags.consultant_alerts && market && !errors.salary && vsMedian <= -5 && (
        <Callout
          tone="warning"
          icon="lightbulb"
          title={`Salary is ${Math.abs(vsMedian)}% below the market median for this role in ${market.city}.`}
          action={
            <Button variant="secondary" onClick={() => update({ salary: suggested })}>
              Use {formatMoney(suggested, c.currency)}
            </Button>
          }
        >
          Median for a {market.role.toLowerCase()} is {formatMoney(market.median, c.currency)} a year <EstimateTag />. Offers below
          the median are declined more often. Similar companies start at {formatMoney(suggested, c.currency)}.
        </Callout>
      )}

      {c.popularBenefit && (
        <fieldset className="rounded-theme border border-slate-200 p-4">
          <legend className="px-1 text-sm font-medium text-slate-800">Benefits</legend>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={form.includePopularBenefit}
              onChange={(e) => update({ includePopularBenefit: e.target.checked })}
              className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--brand-700)]"
            />
            <span>
              <span className="font-medium text-slate-900">{c.popularBenefit.label}</span>{' '}
              <span className="text-slate-600">
                · {formatMoney(c.popularBenefit.monthly, c.currency)} a month <EstimateTag />
              </span>
              <span className="mt-0.5 block text-slate-600">
                {flags.consultant_alerts ? `Recommended: ${c.popularBenefit.adoption} offer it.` : 'Optional.'}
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
        These fields come from {c.name}'s rules. You can set anything at or above the legal floor, never below it.
      </p>
      {cfg.fields.map((raw) => {
        const field = effectiveField(raw, country, form.title)
        return <SchemaField key={field.id} field={field} value={form.terms[field.id]} error={errors[field.id]} onChange={(v) => setTerm(field.id, v)} />
      })}
      <p className="text-xs text-slate-500">Legal limits are illustrative for this demo. Contract template: {cfg.contractTemplateId}.</p>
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
      source={fromPolicy ? 'From your company policy' : undefined}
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
  const f = assessFeasibility(country, {
    now: state.now,
    salary: form.salary,
    title: form.title,
    probationDays: Number(form.terms.probationDays),
    rightToWork: String(form.terms.rightToWork ?? ''),
    requestedStart: form.startDate,
    firstName: form.firstName,
  })
  const startTooSoon = f.meetsRequest === false
  const cfg = countryConfig[country]
  const c = countries[country]
  const { rule, approvers } = approvalChain({ country, salary: form.salary, includePopularBenefit: form.includePopularBenefit })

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
            Earliest start: <span className="font-semibold">{formatEarliest(f.earliest)}</span>.
            {startTooSoon && (
              <>
                {' '}
                <span className="font-semibold text-amber-900">Your start date, {formatDate(form.startDate)}, is no longer possible.</span>
              </>
            )}
          </span>
        </p>
        {startTooSoon && (
          <div className="mt-3">
            <Button variant="secondary" icon="calendar" onClick={() => update({ startDate: f.earliest.from })}>
              Use {formatDate(f.earliest.from)}, the earliest likely start
            </Button>
          </div>
        )}
      </FeasibilityCard>
      <Section title="Role & start date" onEdit={() => goTo(0)}>
        <Item label="Employee" value={`${form.firstName} ${form.lastName} · ${form.personalEmail}`} />
        <Item label="Role" value={`${form.title}, ${form.department}`} />
        <Item label="Manager" value={findPerson(form.managerId)?.name ?? ''} />
        <Item label="Location" value={`${form.city}, ${c.name}`} />
        <Item label="Start date" value={formatDate(form.startDate)} />
      </Section>
      <Section title="Compensation" onEdit={() => goTo(1)}>
        <Item
          label="Annual base salary"
          value={
            <>
              {formatMoney(form.salary, c.currency)} <EstimateTag />
            </>
          }
        />
        {form.includePopularBenefit && c.popularBenefit && <Item label="Benefits" value={c.popularBenefit.label} />}
      </Section>
      <Section title="Country terms" onEdit={() => goTo(2)}>
        {cfg.fields.map((f) => (
          <Item key={f.id} label={f.label} value={term(f.id)} />
        ))}
      </Section>

      <div className="rounded-theme border border-brand-200 bg-brand-50 p-4 text-sm">
        <div className="flex items-center gap-2 font-semibold text-brand-900">
          <Icon name="users" className="h-4 w-4" /> Your approval chain applies
        </div>
        {rule ? (
          <p className="mt-1 text-slate-800">
            {rule.description} This hire goes to{' '}
            {approvers.map((a) => `${findPerson(a.personId)?.name} (${a.role})`).join(', then ')}.
          </p>
        ) : (
          <p className="mt-1 text-slate-800">No approval rule applies. You can submit straight to Pebl.</p>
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
          Edit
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
