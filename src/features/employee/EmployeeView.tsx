/**
 * Maria's view: what the new employee sees on her phone.
 * Co-branded: Northwind Labs first, "Powered by Pebl" second. It answers
 * "Who do I actually work for?" before anything else.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Avatar, Badge, ButtonLink, EstimateTag, PoweredByPebl } from '../../components/ui'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson, specialist } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { hasReached, statusDescription, statusLabel, type Hire } from '../tracker/status'
import { checklistFor, checklistOpen } from './checklist'

export function EmployeeView() {
  const { state } = useStore()
  const hire = state.hire

  return (
    <div className="flex min-h-full items-start justify-center gap-12 bg-slate-100 px-8 py-10">
      <aside className="w-72 pt-6">
        <Link to="/hiring?hire=current" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <Icon name="arrowLeft" className="h-4 w-4" /> Back to HRConnect
        </Link>
        <h1 className="mt-6 text-xl font-semibold text-slate-900">What Maria sees</h1>
        <p className="mt-2 text-sm text-slate-600">
          The new hire's view on her phone. Same hire, same status as the tracker. Northwind's brand comes first; Pebl is the
          legal employer in the background.
        </p>
        <div className="mt-6 rounded-theme border border-slate-200 bg-white p-4 text-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status, shared with the tracker</div>
          <div className="mt-2 font-medium text-slate-900">{hire ? statusLabel(hire.status, hire.firstName) : 'No hire yet'}</div>
          {hire && <p className="mt-1 text-slate-600">{statusDescription(hire.status, hire.firstName)}</p>}
        </div>
      </aside>

      <div
        className="relative w-[390px] shrink-0 overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-white shadow-2xl"
        style={{ height: 800 }}
        aria-label="Maria's phone"
      >
        <div className="flex h-8 items-center justify-between bg-white px-6 text-[11px] font-semibold text-slate-900" aria-hidden>
          <span>9:41</span>
          <span className="h-5 w-24 rounded-full bg-slate-900" />
          <span>5G</span>
        </div>
        <div className="h-[calc(100%-2rem)] overflow-y-auto">
          {!hire || !hasReached(hire, 'sent_to_employee') ? <NotYet hire={hire} /> : <Phone hire={hire} />}
        </div>
      </div>
    </div>
  )
}

function NotYet({ hire }: { hire: Hire | null }) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <Brand />
      <p className="mt-6 text-sm text-slate-600">
        {hire
          ? `${hire.firstName} gets her welcome as soon as the contract is ready. Right now: ${statusLabel(hire.status, hire.firstName).toLowerCase()}.`
          : 'No hire in progress yet. Start one from Add employee.'}
      </p>
      <ButtonLink to={hire ? '/hiring?hire=current' : '/people/new'} variant="secondary" className="mt-6">
        {hire ? 'Open the tracker' : 'Add employee'}
      </ButtonLink>
    </div>
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white" aria-hidden>
        N
      </span>
      <span className="font-semibold text-slate-900">{company.name}</span>
    </div>
  )
}

function Phone({ hire }: { hire: Hire }) {
  const [screen, setScreen] = useState<'home' | 'contract'>('home')
  return screen === 'contract' && hire.status === 'sent_to_employee' ? (
    <ContractScreen hire={hire} onDone={() => setScreen('home')} />
  ) : (
    <HomeScreen hire={hire} onOpenContract={() => setScreen('contract')} />
  )
}

function HomeScreen({ hire, onOpenContract }: { hire: Hire; onOpenContract: () => void }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const manager = findPerson(hire.managerId)
  const items = checklistFor(hire)
  const open = checklistOpen(hire)
  const done = items.filter((i) => state.checklistDone.includes(i.id)).length
  const signed = hasReached(hire, 'signed')

  return (
    <div className="space-y-4 px-5 pb-8 pt-3">
      <div className="flex items-center justify-between">
        <Brand />
        <PoweredByPebl />
      </div>

      <section className="rounded-2xl bg-brand-700 p-5 text-white">
        <p className="text-sm text-brand-100">{hire.status === 'active' ? 'Welcome aboard' : 'Welcome to the team'}</p>
        <h2 className="mt-1 text-2xl font-semibold">Olá, {hire.firstName}!</h2>
        <p className="mt-2 text-[15px] leading-snug text-brand-50">
          You're joining {company.name} as {hire.title}, on {manager?.name.split(' ')[0]}'s {hire.department} team.
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Icon name="calendar" className="h-4 w-4" />
          {hire.status === 'active' ? `Started ${formatDate(hire.startDate)}` : `First day: ${formatDate(hire.startDate)}`}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">Who do I work for?</h3>
        <p className="mt-1 text-[15px] leading-snug text-slate-700">
          <span className="font-medium text-slate-900">{company.name}.</span> Your team, your manager and your work are
          Northwind's. Pebl is your legal employer in {countries[hire.country].name}, so your contract, salary and benefits
          follow local law.
        </p>
      </section>

      {hire.status === 'sent_to_employee' && (
        <button
          type="button"
          onClick={onOpenContract}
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
          <h3 className="font-semibold text-slate-900">Before day one</h3>
          <span className="text-sm text-slate-600">
            {done + (signed ? 1 : 0)} of {items.length + 1} done
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          <ChecklistRow label="Sign your contract" detail="In Portuguese and English." done={signed} locked={false} />
          {items.map((item) => (
            <ChecklistRow
              key={item.id}
              label={item.label}
              detail={item.detail}
              done={state.checklistDone.includes(item.id)}
              locked={!open}
              onDo={() => {
                dispatch({ type: 'completeChecklistItem', id: item.id })
                toast(`${item.label}: done.`)
              }}
            />
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">Your HR specialist</h3>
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
          onClick={() => toast(`Message sent to ${specialist.name.split(' ')[0]}.`)}
          className="mt-3 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Icon name="message" className="h-4 w-4" /> Message {specialist.name.split(' ')[0]}
        </button>
        <p className="mt-2 text-xs text-slate-500">For pay, contract or benefit questions. Questions about your work go to {manager?.name.split(' ')[0]}.</p>
      </section>
    </div>
  )
}

function ChecklistRow({
  label,
  detail,
  done,
  locked,
  onDo,
}: {
  label: string
  detail: string
  done: boolean
  locked: boolean
  onDo?: () => void
}) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? 'bg-brand-600 text-white' : 'border-2 border-slate-300'}`}
        aria-hidden
      >
        {done && <Icon name="check" className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-medium ${done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
          {label}
          <span className="sr-only">{done ? ' (done)' : ' (to do)'}</span>
        </div>
        <div className="text-xs text-slate-600">{locked && !done ? 'Opens after you sign' : detail}</div>
      </div>
      {!done && onDo && !locked && (
        <button
          type="button"
          onClick={onDo}
          className="min-h-[44px] cursor-pointer rounded-xl bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100"
        >
          Do it
        </button>
      )}
    </li>
  )
}

function ContractScreen({ hire, onDone }: { hire: Hire; onDone: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const [read, setRead] = useState(false)
  const [signature, setSignature] = useState('')
  const fullName = `${hire.firstName} ${hire.lastName}`
  const canSign = read && signature.trim().toLowerCase() === fullName.toLowerCase()
  const c = countries[hire.country]

  const rows: [string, React.ReactNode][] = [
    ['Employer', `Pebl, on behalf of ${company.name}`],
    ['Role', `${hire.title}, ${hire.department}`],
    ['Start date', formatDate(hire.startDate)],
    [
      'Annual salary',
      <>
        {formatMoney(hire.salary, c.currency)} <EstimateTag />
      </>,
    ],
    ['Paid', `${c.instalments} times a year`],
    ['Probation', `${hire.terms.probationDays} days`],
    ['Paid leave', `${hire.terms.annualLeaveDays} working days a year`],
    ['Hours', `${hire.terms.weeklyHours} hours a week`],
  ]

  return (
    <div className="px-5 pb-8 pt-3">
      <button type="button" onClick={onDone} className="flex min-h-[44px] cursor-pointer items-center gap-1 text-sm font-medium text-slate-700">
        <Icon name="arrowLeft" className="h-4 w-4" /> Back
      </button>
      <h2 className="text-xl font-semibold text-slate-900">Your employment contract</h2>
      <p className="mt-1 text-sm text-slate-600">Portuguese and English versions. The Portuguese version is the legal one.</p>
      <Badge tone="brand">Checked against Portuguese law by Pebl</Badge>

      <dl className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 py-2.5 text-sm">
            <dt className="text-slate-600">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-slate-800">
        <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} className="mt-0.5 h-5 w-5 cursor-pointer accent-[var(--brand-700)]" />
        I've read the full contract (12 pages)
      </label>

      <label htmlFor="signature" className="mt-3 block text-sm font-medium text-slate-800">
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
      {signature && !canSign && (
        <p className="mt-1.5 text-xs text-slate-600">
          {read ? `Type your name exactly as it appears: ${fullName}.` : 'Tick the box above to confirm you have read the contract.'}
        </p>
      )}

      <button
        type="button"
        disabled={!canSign}
        onClick={() => {
          dispatch({ type: 'signContract' })
          toast('Contract signed. Welcome to Northwind Labs!')
          onDone()
        }}
        className="mt-5 min-h-[52px] w-full cursor-pointer rounded-xl bg-brand-700 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
      >
        Sign contract
      </button>
      <p className="mt-3 text-center text-xs text-slate-500">Demo only. Not a real contract.</p>
    </div>
  )
}
