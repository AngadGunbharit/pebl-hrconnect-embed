import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PoweredByPebl, SharedTag } from '../../components/ui'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Badge, Button, ButtonLink, Callout, Drawer, EstimateTag } from '../../components/ui'
import { countries } from '../../data/countries'
import { formatDate, formatShortDate, formatTime } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { estimateCost } from '../quote/estimateCost'
import type { NativeHire } from '../../data/hires'
import { AUTO_RETRY_MS, HireSyncLine, RetryButton, useHrHire, useStuckEvent } from '../sync/SyncStatus'
import {
  blockerFor,
  HAPPY_PATH,
  hasReached,
  hireName,
  STATUS,
  startDateRisk,
  statusDescription,
  statusLabel,
  waitingOn,
} from './status'
import { t, tr } from '../../i18n'
import type { MessageKey } from '../../i18n/en'
import { findPerson } from '../../data/people'
import { companyTasks, ownerLabel, readiness, templateName } from '../employee/tasks'
import type { Hire } from './status'

export function HireDrawer({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const hire = useHrHire()!
  const stuck = useStuckEvent()
  const risk = startDateRisk(hire, state.now)
  const waiting = waitingOn(hire)
  const blocker = blockerFor(hire)
  const e = estimateCost(hire.country, hire.salary, { includePopularBenefit: hire.includePopularBenefit })
  const currentIndex = HAPPY_PATH.indexOf(hire.status)
  const reached = (s: (typeof HAPPY_PATH)[number]) => hire.history.find((h) => h.status === s)?.at

  return (
    <Drawer
      title={
        <div className="flex items-center gap-2">
          {hireName(hire)} <Badge tone="brand">{t('card.eor')}</Badge>
        </div>
      }
      onClose={onClose}
      width="w-[560px]"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <PoweredByPebl />
          <div className="ml-auto flex gap-2 [&>button]:whitespace-nowrap">
            <SpecialistButton />
            {hire.status !== 'active' && hire.status !== 'cancelled' && (
              <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                {t('drawer.cancelHire')}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <p className="text-sm text-slate-600">
        {t('drawer.meta', { title: hire.title, city: hire.city, country: countries[hire.country].name, date: formatDate(hire.startDate) })}
      </p>
      <HireSyncLine />

      {/* Whose move it is, and what to do about it. */}
      <div className="mt-5 space-y-3">
        {stuck && (
          <Callout tone="warning" icon="clock" title={t('drawer.syncDelayed')}>
            {tr('drawer.syncBody', {
              name: hire.firstName,
              status: <span className="font-medium">{statusLabel(hire.status, hire.firstName)}</span>,
              seconds: AUTO_RETRY_MS / 1000,
            })}
            <div className="mt-3">
              <RetryButton id={stuck.id} />
            </div>
          </Callout>
        )}
        <Callout
          tone={waiting.owner === 'you' ? 'warning' : waiting.owner === 'none' ? 'success' : 'info'}
          icon={waiting.owner === 'you' ? 'flag' : waiting.owner === 'none' ? 'check' : 'clock'}
          title={waiting.text}
        >
          {blocker ? blocker.detail : statusDescription(hire.status, hire.firstName)}
          {hire.status === 'contract_ready' && (
            <div className="mt-3">
              <Button
                onClick={() => {
                  dispatch({ type: 'approveContract' })
                  toast(t('drawer.contractApproved'))
                }}
              >
                {t('drawer.approveContract')}
              </Button>
            </div>
          )}
          {blocker?.code === 'deposit_unpaid' && (
            <div className="mt-3 flex items-center gap-2">
              <Button
                onClick={() => {
                  dispatch({ type: 'payDeposit' })
                  toast(t('drawer.depositPaid', { name: hire.firstName }))
                }}
              >
                {t('drawer.payDeposit', { amount: formatMoney(e.monthlyTotal, e.currency) })}
              </Button>
              <EstimateTag />
            </div>
          )}
        </Callout>

        {hire.status !== 'cancelled' && (
          <Callout tone={risk.atRisk ? 'danger' : 'success'} icon={risk.atRisk ? 'alert' : 'calendar'} title={risk.label}>
            {risk.reason}
          </Callout>
        )}
      </div>

      {hire.status !== 'cancelled' && hasReached(hire, 'submitted') && <ReadinessPanel hire={hire} />}

      {hasReached(hire, 'sent_to_employee') && (
        <div className="mt-3">
          <ButtonLink to="/employee" variant="secondary" icon="phone">
            {t('drawer.viewAs', { name: hire.firstName })}
          </ButtonLink>
        </div>
      )}

      <h3 className="mt-6 text-sm font-semibold text-slate-900">{t('drawer.timeline')}</h3>
      <ol className="mt-3">
        {HAPPY_PATH.map((s, i) => {
          const at = reached(s)
          const isCurrent = s === hire.status
          const isDone = hire.status !== 'cancelled' && i < currentIndex
          const isLast = i === HAPPY_PATH.length - 1
          return (
            <li key={s} className="relative flex gap-3 pb-4">
              {!isLast && <span className={`absolute left-[11px] top-6 h-full w-0.5 ${isDone ? 'bg-brand-600' : 'bg-slate-200'}`} aria-hidden />}
              <span
                className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  isDone ? 'bg-brand-600 text-white' : isCurrent ? 'border-2 border-brand-600 bg-surface' : 'border-2 border-slate-300 bg-surface'
                }`}
              >
                {isDone && <Icon name="check" className="h-3.5 w-3.5" />}
                {isCurrent && <span className="h-2 w-2 rounded-full bg-brand-600" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm ${isCurrent ? 'font-semibold text-slate-900' : isDone ? 'text-slate-800' : 'text-slate-500'}`}>
                    {statusLabel(s, hire.firstName)}
                    {isCurrent && <span className="sr-only">{t('drawer.current')}</span>}
                  </span>
                  <span className="text-xs text-slate-500">
                    {at ? `${formatShortDate(at)}, ${formatTime(at)}` : isCurrent ? t('drawer.now') : STATUS[s].expected}
                  </span>
                </div>
                {isCurrent && <p className="mt-0.5 text-xs text-slate-600">{statusDescription(s, hire.firstName)}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      {hire.status === 'cancelled' && <Callout tone="neutral" title={t('drawer.cancelled')} />}

      {confirmCancel && (
        <div className="mt-4 rounded-theme border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-medium text-red-900">{t('drawer.cancelQ', { name: hireName(hire) })}</p>
          <p className="mt-1 text-red-900">{t('drawer.cancelBody', { name: hire.firstName })}</p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: 'cancel' })
                setConfirmCancel(false)
              }}
            >
              {t('drawer.yesCancel')}
            </Button>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
              {t('drawer.keep')}
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  )
}

export function NativeHireDrawer({ hire, onClose }: { hire: NativeHire; onClose: () => void }) {
  return (
    <Drawer title={hire.name} onClose={onClose}>
      <p className="text-sm text-slate-600">
        {t('drawer.meta', { title: hire.title, city: hire.city, country: countries[hire.country].name, date: formatDate(hire.startDate) })}
      </p>
      <div className="mt-5">
        <Callout tone={hire.owner === 'you' ? 'warning' : 'info'} title={hire.waiting}>
          {t('drawer.native', { country: hire.country })}
        </Callout>
      </div>
    </Drawer>
  )
}

/**
 * Two kinds of readiness, side by side and never mixed:
 * employment (Pebl: contract and statutory tasks, completion only, no personal details)
 * and operational (the customer's own template: orientation, training, access).
 */
function ReadinessPanel({ hire }: { hire: Hire }) {
  const { dispatch } = useStore()
  const toast = useToast()
  const signed = hasReached(hire, 'signed')
  const r = readiness({ ...hire, signed })
  const tasks = companyTasks(hire.companyTemplate)
  const manager = findPerson(hire.managerId)?.name ?? ''
  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-slate-900">{t('ready.title')}</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-theme border border-slate-200 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-900">{t('ready.employment')}</span>
            <Badge tone={r.employment.ready ? 'success' : 'neutral'} icon={r.employment.ready ? 'check' : undefined}>
              {r.employment.ready ? t('ready.ready') : t('ready.notYet')}
            </Badge>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {t('ready.employmentBy')} <SharedTag />
          </p>
          <ul className="mt-3 space-y-1.5 text-slate-700">
            <li className="flex items-center gap-2">
              <Icon name={r.employment.signed ? 'check' : 'clock'} className={`h-4 w-4 ${r.employment.signed ? 'text-brand-600' : 'text-slate-400'}`} />
              {r.employment.signed ? t('ready.signed') : t('ready.notSigned')}
            </li>
            <li className="flex items-center gap-2">
              <Icon name={r.employment.done === r.employment.total ? 'check' : 'clock'} className={`h-4 w-4 ${r.employment.done === r.employment.total ? 'text-brand-600' : 'text-slate-400'}`} />
              {t('ready.employmentTasks', { done: r.employment.done, total: r.employment.total })}
            </li>
          </ul>
          <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
            <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t('ready.private', { name: hire.firstName })}
          </p>
        </div>

        <div className="rounded-theme border border-slate-200 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-900">{t('ready.operational')}</span>
            <Badge tone={r.operational.ready ? 'success' : 'neutral'}>{t('ready.count', { done: r.operational.done, total: r.operational.total })}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {t('phone.templateLine', { name: templateName(hire.companyTemplate.id), version: hire.companyTemplate.version })}
          </p>
          <ul className="mt-3 space-y-2">
            {tasks.map((x) => {
              const done = hire.companyTasksDone.includes(x.id)
              const hrMarks = x.owner !== 'employee'
              return (
                <li key={x.id} className="flex items-start gap-2">
                  <Icon name={done ? 'check' : 'clock'} className={`mt-0.5 h-4 w-4 shrink-0 ${done ? 'text-brand-600' : 'text-slate-400'}`} />
                  <div className="min-w-0 flex-1">
                    <div className={done ? 'text-slate-500' : 'text-slate-800'}>
                      {x.label}
                      <span className="sr-only">{done ? t('phone.srDone') : t('phone.srTodo')}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {t(`ctask.ownerRole.${x.owner}` as MessageKey)}
                      {x.owner !== 'it' && ` · ${ownerLabel(x.owner, hire.firstName, manager)}`}
                    </div>
                  </div>
                  {!done && signed && hrMarks && (
                    <button
                      type="button"
                      onClick={() => {
                        dispatch({ type: 'completeCompanyTask', id: x.id })
                        toast(t('task.done', { task: x.label }))
                      }}
                      className="shrink-0 cursor-pointer whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
                    >
                      {t('ready.markDone')}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{t('ready.independent')}</p>
    </div>
  )
}
