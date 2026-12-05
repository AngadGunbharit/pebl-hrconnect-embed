import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Avatar, ButtonLink, EstimateTag, PoweredByPebl } from '../../components/ui'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson, specialist } from '../../data/people'
import { addBusinessDays, formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { hasReached, statusLabel, type Hire } from '../tracker/status'
import { EMPLOYEE_TASKS, TASK_COUNT, tasksLeft, type EmployeeTask } from './tasks'
import { TimeOffSection } from './TimeOffSection'

type Screen = { name: 'home' } | { name: 'contract' } | { name: 'fullContract' } | { name: 'task'; task: EmployeeTask } | { name: 'timeoff' }

export const SENSITIVE_NOTE = "Your bank and ID details go to Pebl only. Northwind Labs sees that they're complete, not the details."

/** Mobile button: 48px tall, full width. */
const primaryBtn =
  'min-h-[48px] w-full cursor-pointer rounded-xl bg-brand-700 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600'

export function Phone() {
  const { state } = useStore()
  const hire = state.hire
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const home = () => setScreen({ name: 'home' })

  if (!hire || hire.status === 'cancelled' || !hasReached(hire, 'sent_to_employee')) return <NotYet />

  switch (screen.name) {
    case 'contract':
      return hire.status === 'sent_to_employee' ? (
        <ContractScreen hire={hire} onBack={home} onReadFull={() => setScreen({ name: 'fullContract' })} />
      ) : (
        <HomeScreen hire={hire} go={setScreen} />
      )
    case 'fullContract':
      return <FullContract hire={hire} onBack={() => setScreen({ name: 'contract' })} />
    case 'task':
      return <TaskForm task={screen.task} onBack={home} />
    case 'timeoff':
      return <TimeOffSection hire={hire} onBack={home} />
    default:
      return <HomeScreen hire={hire} go={setScreen} />
  }
}

function NotYet() {
  const { state } = useStore()
  const hire = state.hire
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <Brand />
      <p className="mt-6 text-sm text-slate-600">
        {hire && hire.status !== 'cancelled'
          ? `Maria's welcome opens when her contract is ready. Right now: ${statusLabel(hire.status, hire.firstName).toLowerCase()}.`
          : 'No hire in progress yet. Start one from Add employee.'}
      </p>
      <ButtonLink to={hire ? '/hiring?hire=current' : '/people/new'} variant="secondary" className="mt-6">
        {hire ? 'Open the tracker' : 'Add employee'}
      </ButtonLink>
    </div>
  )
}

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white" aria-hidden>
        N
      </span>
      <span className="font-semibold text-slate-900">{company.name}</span>
    </div>
  )
}

export function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[44px] cursor-pointer items-center gap-1 text-sm font-medium text-slate-700">
      <Icon name="arrowLeft" className="h-4 w-4" /> {label}
    </button>
  )
}

// ── Home ─────────────────────────────────────────────────────

function HomeScreen({ hire, go }: { hire: Hire; go: (s: Screen) => void }) {
  const { state } = useStore()
  const toast = useToast()
  const manager = findPerson(hire.managerId)
  const signed = hasReached(hire, 'signed')
  const left = tasksLeft(hire.tasksDone)
  const done = TASK_COUNT - left
  const call = addBusinessDays(state.now, 2)

  return (
    <div className="space-y-4 px-5 pb-8 pt-3">
      <div className="flex items-center justify-between">
        <Brand />
        <PoweredByPebl />
      </div>

      <section className="rounded-2xl bg-brand-700 p-5 text-white">
        <h2 className="text-2xl font-semibold leading-tight">Welcome to Northwind Labs, {hire.firstName}.</h2>
        <p className="mt-2 text-[15px] leading-snug text-brand-50">
          {hire.title}, on {manager?.name.split(' ')[0]}'s {hire.department} team.
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Icon name="calendar" className="h-4 w-4" />
          {hire.status === 'active' ? `Started ${formatDate(hire.startDate)}` : `First day: ${formatDate(hire.startDate)}`}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">Who do I work for?</h3>
        <p className="mt-1 text-[15px] leading-snug text-slate-700">
          You work for {company.name}. Pebl is your legal employer in {countries[hire.country].name}, which means Pebl runs
          your contract, payroll and benefits under Portuguese law.
        </p>
      </section>

      {hire.status === 'sent_to_employee' && (
        <button
          type="button"
          onClick={() => go({ name: 'contract' })}
          className="flex min-h-[56px] w-full cursor-pointer items-center justify-between rounded-2xl bg-amber-50 p-4 text-left ring-1 ring-amber-200"
        >
          <span>
            <span className="block font-semibold text-amber-950">Your contract is ready to sign</span>
            <span className="block text-sm text-amber-900">Takes about 3 minutes</span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 text-amber-900" />
        </button>
      )}

      <section className="rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">{left === 0 ? 'Ready for day one' : 'Before day one'}</h3>
          <span className="text-sm text-slate-600">
            {done} of {TASK_COUNT} done
          </span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={TASK_COUNT} aria-valuenow={done} aria-label="Onboarding progress">
          <div className="h-2 rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${(done / TASK_COUNT) * 100}%` }} />
        </div>
        {left === 0 ? (
          <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
            All set. Your laptop ships this week, and Sam will see you on {formatDate(hire.startDate)}.
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {EMPLOYEE_TASKS.map((task) => {
              const isDone = hire.tasksDone.includes(task.id)
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    disabled={!signed || isDone}
                    onClick={() => go({ name: 'task', task })}
                    className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-xl px-1 text-left hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${isDone ? 'bg-brand-600 text-white' : 'border-2 border-slate-300'}`}
                      aria-hidden
                    >
                      {isDone && <Icon name="check" className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm font-medium ${isDone ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                        {task.label}
                        <span className="sr-only">{isDone ? ' (done)' : ' (to do)'}</span>
                      </span>
                      <span className="block text-xs text-slate-600">{!signed ? 'Opens after you sign' : task.detail}</span>
                    </span>
                    {signed && !isDone && <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
          <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {SENSITIVE_NOTE}
        </p>
      </section>

      {signed && (
        <button
          type="button"
          onClick={() => go({ name: 'timeoff' })}
          className="flex min-h-[56px] w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-4 text-left hover:bg-slate-50"
        >
          <span className="flex items-center gap-3">
            <Icon name="calendar" className="h-5 w-5 text-brand-700" />
            <span>
              <span className="block font-semibold text-slate-900">Time off</span>
              <span className="block text-sm text-slate-600">Request leave and see your balance</span>
            </span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 text-slate-400" />
        </button>
      )}

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">Your Pebl HR specialist</h3>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={specialist.name} tone="brand" />
          <div className="text-sm">
            <div className="font-medium text-slate-900">{specialist.name}</div>
            <div className="text-slate-600">
              Speaks {specialist.languages}. {specialist.responseTime}.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => toast(`Welcome call booked with ${specialist.name.split(' ')[0]}: ${formatDate(call)}, 10:00 Lisbon time.`)}
          className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Icon name="calendar" className="h-4 w-4" /> Book welcome call
        </button>
        <p className="mt-2 text-xs text-slate-500">
          For pay, contract or benefit questions. Questions about your work go to {manager?.name.split(' ')[0]}.
        </p>
      </section>
    </div>
  )
}

// ── Contract ─────────────────────────────────────────────────

function ContractScreen({ hire, onBack, onReadFull }: { hire: Hire; onBack: () => void; onReadFull: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const [accepted, setAccepted] = useState(false)
  const [signature, setSignature] = useState('')
  const fullName = `${hire.firstName} ${hire.lastName}`
  const nameMatches = signature.trim().toLowerCase() === fullName.toLowerCase()
  const c = countries[hire.country]
  const instalment = Math.round(hire.salary / c.instalments)

  const rows: [string, React.ReactNode][] = [
    ['Role', `${hire.title}, ${hire.department}`],
    ['Start date', formatDate(hire.startDate)],
    [
      'Salary',
      <>
        {formatMoney(hire.salary, c.currency)} a year, in {c.instalments} payments of {formatMoney(instalment, c.currency)} <EstimateTag />
      </>,
    ],
    ['Paid leave', `${hire.terms.annualLeaveDays} working days a year`],
    ['Probation', `${hire.terms.probationDays} days`],
    ['Notice', '30 days from you during your first 2 years'],
    ['Employer', `Pebl, on behalf of ${company.name}`],
  ]

  return (
    <div className="px-5 pb-8 pt-3">
      <BackButton onClick={onBack} />
      <h2 className="text-xl font-semibold text-slate-900">Your employment contract</h2>
      <p className="mt-1 text-sm text-slate-600">The summary first. Checked against Portuguese law by Pebl.</p>

      <dl className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-2.5 text-sm">
            <dt className="shrink-0 text-slate-600">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={onReadFull}
        className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-between rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
      >
        <span className="flex items-center gap-2">
          <Icon name="file" className="h-4 w-4" /> Read full contract
        </span>
        <Icon name="chevronRight" className="h-4 w-4" />
      </button>

      <label htmlFor="signature" className="mt-5 block text-sm font-medium text-slate-800">
        Type your full name to sign
      </label>
      <input
        id="signature"
        value={signature}
        onChange={(e) => setSignature(e.target.value)}
        placeholder={fullName}
        autoComplete="name"
        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-4 font-serif text-lg italic focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      {signature && !nameMatches && <p className="mt-1.5 text-xs text-slate-600">Type your name exactly as it appears: {fullName}.</p>}

      <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--brand-700)]"
        />
        I have read the contract and agree to its terms.
      </label>

      <button
        type="button"
        disabled={!accepted || !nameMatches}
        onClick={() => {
          dispatch({ type: 'signContract' })
          toast('Contract signed. Welcome to Northwind Labs!')
          onBack()
        }}
        className={`mt-4 ${primaryBtn}`}
      >
        Sign
      </button>
    </div>
  )
}

function FullContract({ hire, onBack }: { hire: Hire; onBack: () => void }) {
  const c = countries[hire.country]
  const sections: [string, string][] = [
    ['1. Parties', `Pebl (the Employer) employs ${hire.firstName} ${hire.lastName} (the Employee) to work for ${company.name} (the Client) in ${c.name}.`],
    ['2. Role and place of work', `The Employee works as ${hire.title} in ${hire.city}, reporting day to day to a manager at ${company.name}.`],
    ['3. Start date and term', `Employment starts on ${formatDate(hire.startDate)} and has no fixed end date.`],
    ['4. Pay', `${formatMoney(hire.salary, c.currency)} gross a year, paid in ${c.instalments} instalments, including holiday and Christmas allowances.`],
    ['5. Working time', `${hire.terms.weeklyHours} hours a week, Monday to Friday.`],
    ['6. Holidays', `${hire.terms.annualLeaveDays} working days of paid leave a year, plus public holidays.`],
    ['7. Probation', `The first ${hire.terms.probationDays} days are a probation period.`],
    ['8. Ending employment', 'Either side may end employment with the notice required by Portuguese law.'],
  ]
  return (
    <div className="px-5 pb-8 pt-3">
      <BackButton onClick={onBack} label="Back to summary" />
      <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">Sample text for this demo. Not a real contract.</div>
      <h2 className="mt-3 text-xl font-semibold text-slate-900">Employment contract</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
        {sections.map(([title, body]) => (
          <section key={title}>
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p>{body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}

// ── Task forms ───────────────────────────────────────────────

function TaskForm({ task, onBack }: { task: EmployeeTask; onBack: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(task.fields.map((f) => [f.id, f.sample])))
  const complete = task.fields.every((f) => values[f.id]?.trim())

  return (
    <form
      className="px-5 pb-8 pt-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!complete) return
        dispatch({ type: 'completeEmployeeTask', id: task.id })
        toast(`${task.label}: done.`)
        onBack()
      }}
    >
      <BackButton onClick={onBack} />
      <h2 className="text-xl font-semibold text-slate-900">{task.label}</h2>
      <p className="mt-1 text-sm text-slate-600">{task.detail}</p>
      <div className="mt-5 space-y-4">
        {task.fields.map((f) => (
          <div key={f.id}>
            <label htmlFor={`task-${f.id}`} className="block text-sm font-medium text-slate-800">
              {f.label}
            </label>
            {f.kind === 'select' ? (
              <select
                id={`task-${f.id}`}
                value={values[f.id]}
                onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                className="mt-1.5 block min-h-[48px] w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {f.options!.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                id={`task-${f.id}`}
                value={values[f.id]}
                onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-base focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">Sample values for the demo.</p>
      {task.sensitive && (
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
          <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {SENSITIVE_NOTE}
        </p>
      )}
      <button type="submit" disabled={!complete} className={`mt-5 ${primaryBtn}`}>
        Save
      </button>
    </form>
  )
}
