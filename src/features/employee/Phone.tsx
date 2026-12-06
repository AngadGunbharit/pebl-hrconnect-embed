import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Avatar, ButtonLink, EstimateTag, PoweredByPebl, SharedTag } from '../../components/ui'
import { company } from '../../data/company'
import { countries } from '../../data/countries'
import { findPerson, specialist } from '../../data/people'
import { addBusinessDays, formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { hasReached, statusLabel, type Hire } from '../tracker/status'
import { companyTasks, EMPLOYEE_TASKS, ownerLabel, TASK_COUNT, tasksLeft, templateName, type CompanyTask, type EmployeeTask } from './tasks'
import { TimeOffSection } from './TimeOffSection'
import { intlLocale, t, tp } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

type Screen =
  | { name: 'home' }
  | { name: 'contract' }
  | { name: 'fullContract' }
  | { name: 'task'; task: EmployeeTask }
  | { name: 'companyTask'; task: CompanyTask }
  | { name: 'timeoff' }

const sensitiveNote = () => t('phone.sensitive')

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
    case 'companyTask':
      return <CompanyTaskScreen task={screen.task} onBack={home} />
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
          ? t('phone.notYet', { status: statusLabel(hire.status, hire.firstName).toLocaleLowerCase(intlLocale()) })
          : t('phone.noHire')}
      </p>
      <ButtonLink to={hire ? '/hiring?hire=current' : '/people/new'} variant="secondary" className="mt-6">
        {hire ? t('phone.openTracker') : t('add.title')}
      </ButtonLink>
    </div>
  )
}

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white" aria-hidden>
        {company.name[0]}
      </span>
      <span className="font-semibold text-slate-900">{company.name}</span>
    </div>
  )
}

export function BackButton({ onClick, label = t('common.back') }: { onClick: () => void; label?: string }) {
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
        <h2 className="text-2xl font-semibold leading-tight">{t('phone.welcome', { name: hire.firstName })}</h2>
        <p className="mt-2 text-[15px] leading-snug text-brand-50">
          {t('phone.team', { title: hire.title, manager: manager?.name.split(' ')[0] ?? '', department: hire.department })}
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Icon name="calendar" className="h-4 w-4" />
          {t(hire.status === 'active' ? 'phone.started' : 'phone.firstDay', { date: formatDate(hire.startDate) })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">{t('phone.whoTitle')}</h3>
        <p className="mt-1 text-[15px] leading-snug text-slate-700">
          {t('phone.whoBody', { company: company.name, country: countries[hire.country].name })}
        </p>
      </section>

      {hire.status === 'sent_to_employee' && (
        <button
          type="button"
          onClick={() => go({ name: 'contract' })}
          className="flex min-h-[56px] w-full cursor-pointer items-center justify-between rounded-2xl bg-amber-50 p-4 text-left ring-1 ring-amber-200"
        >
          <span>
            <span className="block font-semibold text-amber-950">{t('phone.contractReady')}</span>
            <span className="block text-sm text-amber-900">{t('phone.threeMin')}</span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 text-amber-900" />
        </button>
      )}

      <section className="rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">{left === 0 ? t('phone.readyDayOne') : t('phone.beforeDayOne')}</h3>
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              {t('phone.employmentTrack')} <SharedTag />
            </p>
          </div>
          <span className="text-sm text-slate-600">
            {t('phone.doneOf', { done, total: TASK_COUNT })}
          </span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={TASK_COUNT} aria-valuenow={done} aria-label={t('phone.progress')}>
          <div className="h-2 rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${(done / TASK_COUNT) * 100}%` }} />
        </div>
        {left === 0 ? (
          <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
            {t('phone.allSet', { date: formatDate(hire.startDate) })}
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
                        <span className="sr-only">{isDone ? t('phone.srDone') : t('phone.srTodo')}</span>
                      </span>
                      <span className="block text-xs text-slate-600">{!signed ? t('phone.afterSign') : task.detail}</span>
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
          {sensitiveNote()}
        </p>
      </section>

      <CompanyChecklist hire={hire} go={go} />

      {signed && (
        <button
          type="button"
          onClick={() => go({ name: 'timeoff' })}
          className="flex min-h-[56px] w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-4 text-left hover:bg-slate-50"
        >
          <span className="flex items-center gap-3">
            <Icon name="calendar" className="h-5 w-5 text-brand-700" />
            <span>
              <span className="block font-semibold text-slate-900">{t('nav.timeOff')}</span>
              <span className="block text-sm text-slate-600">{t('phone.timeOffSub')}</span>
            </span>
          </span>
          <Icon name="chevronRight" className="h-5 w-5 text-slate-400" />
        </button>
      )}

      <section className="rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-900">{t('phone.specialist')}</h3>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={specialist.name} tone="brand" />
          <div className="text-sm">
            <div className="font-medium text-slate-900">{specialist.name}</div>
            <div className="text-slate-600">
              {t('phone.speaks', { languages: specialist.languages, responseTime: specialist.responseTime })}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => toast(t('phone.callBooked', { name: specialist.name.split(' ')[0], date: formatDate(call) }))}
          className="mt-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Icon name="calendar" className="h-4 w-4" /> {t('phone.bookCall')}
        </button>
        <p className="mt-2 text-xs text-slate-500">
          {t('phone.specialistFor', { manager: manager?.name.split(' ')[0] ?? '' })}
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
    [t('hire.role'), `${hire.title}, ${hire.department}`],
    [t('hire.startDate'), formatDate(hire.startDate)],
    [
      t('contract.salary'),
      <>
        {t('contract.salaryValue', { amount: formatMoney(hire.salary, c.currency), n: c.instalments, instalment: formatMoney(instalment, c.currency) })}{' '}
        <EstimateTag />
      </>,
    ],
    [t('contract.leave'), t('contract.leaveValue', { days: hire.terms.annualLeaveDays })],
    [t('profile.probation'), tp('common.days', Number(hire.terms.probationDays))],
    [t('contract.notice'), t('contract.noticeValue')],
    [t('contract.employer'), t('contract.employerValue', { company: company.name })],
  ]

  return (
    <div className="px-5 pb-8 pt-3">
      <BackButton onClick={onBack} />
      <h2 className="text-xl font-semibold text-slate-900">{t('contract.title')}</h2>
      <p className="mt-1 text-sm text-slate-600">{t('contract.summary')}</p>
      <SharedTag className="mt-2" />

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
          <Icon name="file" className="h-4 w-4" /> {t('contract.readFull')}
        </span>
        <Icon name="chevronRight" className="h-4 w-4" />
      </button>

      <label htmlFor="signature" className="mt-5 block text-sm font-medium text-slate-800">
        {t('contract.typeName')}
      </label>
      <input
        id="signature"
        value={signature}
        onChange={(e) => setSignature(e.target.value)}
        placeholder={fullName}
        autoComplete="name"
        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-4 font-serif text-lg italic focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      {signature && !nameMatches && <p className="mt-1.5 text-xs text-slate-600">{t('contract.exact', { name: fullName })}</p>}

      <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand-700"
        />
        {t('contract.agree')}
      </label>

      <button
        type="button"
        disabled={!accepted || !nameMatches}
        onClick={() => {
          dispatch({ type: 'signContract' })
          toast(t('contract.signed'))
          onBack()
        }}
        className={`mt-4 ${primaryBtn}`}
      >
        {t('contract.sign')}
      </button>
    </div>
  )
}

function FullContract({ hire, onBack }: { hire: Hire; onBack: () => void }) {
  const c = countries[hire.country]
  const sections: [string, string][] = [
    [t('contract.s1'), t('contract.s1b', { name: `${hire.firstName} ${hire.lastName}`, company: company.name, country: c.name })],
    [t('contract.s2'), t('contract.s2b', { title: hire.title, city: hire.city, company: company.name })],
    [t('contract.s3'), t('contract.s3b', { date: formatDate(hire.startDate) })],
    [t('contract.s4'), t('contract.s4b', { amount: formatMoney(hire.salary, c.currency), n: c.instalments })],
    [t('contract.s5'), t('contract.s5b', { hours: hire.terms.weeklyHours })],
    [t('contract.s6'), t('contract.s6b', { days: hire.terms.annualLeaveDays })],
    [t('contract.s7'), t('contract.s7b', { days: hire.terms.probationDays })],
    [t('contract.s8'), t('contract.s8b')],
  ]
  return (
    <div className="px-5 pb-8 pt-3">
      <BackButton onClick={onBack} label={t('contract.backSummary')} />
      <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">{t('contract.sample')}</div>
      <h2 className="mt-3 text-xl font-semibold text-slate-900">{t('contract.heading')}</h2>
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
        toast(t('task.done', { task: task.label }))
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
                className="mt-1.5 block min-h-[48px] w-full cursor-pointer rounded-xl border border-slate-300 bg-surface px-3 text-base focus:outline-none focus:ring-2 focus:ring-brand-500"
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
      <p className="mt-3 text-xs text-slate-500">{t('task.sampleValues')}</p>
      {task.sensitive && (
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
          <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {sensitiveNote()}
        </p>
      )}
      <button type="submit" disabled={!complete} className={`mt-5 ${primaryBtn}`}>
        {t('common.save')}
      </button>
    </form>
  )
}

// ── Company onboarding (the customer's template) ────────────────

/** The customer's own checklist. Separate from employment: it never changes her contract, pay or start. */
function CompanyChecklist({ hire, go }: { hire: Hire; go: (s: Screen) => void }) {
  const signed = hasReached(hire, 'signed')
  const tasks = companyTasks(hire.companyTemplate)
  const done = tasks.filter((x) => hire.companyTasksDone.includes(x.id)).length
  const manager = findPerson(hire.managerId)?.name.split(' ')[0] ?? ''
  return (
    <section className="rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900">{t('phone.fromCompany', { company: company.name })}</h3>
          <p className="text-xs text-slate-500">{t('phone.templateLine', { name: templateName(hire.companyTemplate.id), version: hire.companyTemplate.version })}</p>
        </div>
        <span className="text-sm text-slate-600">{t('phone.doneOf', { done, total: tasks.length })}</span>
      </div>
      <ul className="mt-2 space-y-1">
        {tasks.map((task) => {
          const isDone = hire.companyTasksDone.includes(task.id)
          const mine = task.owner === 'employee'
          return (
            <li key={task.id}>
              <button
                type="button"
                disabled={!signed || isDone || !mine}
                onClick={() => go({ name: 'companyTask', task })}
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
                    <span className="sr-only">{isDone ? t('phone.srDone') : t('phone.srTodo')}</span>
                  </span>
                  <span className="block text-xs text-slate-600">
                    {!signed ? t('phone.afterSign') : mine ? task.detail : t('phone.setUpBy', { owner: ownerLabel(task.owner, hire.firstName, manager) })}
                  </span>
                </span>
                {signed && !isDone && mine && <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
        <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {t('phone.companyNote', { company: company.name })}
      </p>
    </section>
  )
}

function CompanyTaskScreen({ task, onBack }: { task: CompanyTask; onBack: () => void }) {
  const { dispatch } = useStore()
  const toast = useToast()
  return (
    <div className="px-5 pb-8 pt-3">
      <BackButton onClick={onBack} />
      <div className="text-xs font-medium text-brand-700">{t('phone.fromCompany', { company: company.name })}</div>
      <h2 className="mt-1 text-xl font-semibold text-slate-900">{task.label}</h2>
      <p className="mt-1 text-sm text-slate-600">{task.detail}</p>
      <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">{t(`ctask.${task.id}.body` as MessageKey)}</p>
      <button
        type="button"
        onClick={() => {
          dispatch({ type: 'completeCompanyTask', id: task.id })
          toast(t('task.done', { task: task.label }))
          onBack()
        }}
        className={`mt-5 ${primaryBtn}`}
      >
        {t('phone.markDone')}
      </button>
    </div>
  )
}
