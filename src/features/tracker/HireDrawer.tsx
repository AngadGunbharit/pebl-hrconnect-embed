import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { PoweredByPebl } from '../../components/ui'
import { SpecialistButton } from '../../components/pebl'
import { useToast } from '../../components/Toast'
import { Badge, Button, ButtonLink, Callout, Drawer, EstimateTag } from '../../components/ui'
import { countries } from '../../data/countries'
import { formatDate, formatShortDate, parseDate } from '../../lib/dates'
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
          {hireName(hire)} <Badge tone="brand">EOR · Pebl</Badge>
        </div>
      }
      onClose={onClose}
      width="w-[560px]"
      footer={
        <div className="flex items-center justify-between">
          <PoweredByPebl />
          <div className="flex gap-2">
            <SpecialistButton />
            {hire.status !== 'active' && hire.status !== 'cancelled' && (
              <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                Cancel hire
              </Button>
            )}
          </div>
        </div>
      }
    >
      <p className="text-sm text-slate-600">
        {hire.title} · {hire.city}, {countries[hire.country].name} · Starts {formatDate(hire.startDate)}
      </p>
      <HireSyncLine />

      {/* Whose move it is, and what to do about it. */}
      <div className="mt-5 space-y-3">
        {stuck && (
          <Callout tone="warning" icon="clock" title="Sync delayed. We'll retry automatically. Nothing is lost.">
            Pebl has an update for {hire.firstName} that hasn't reached HRConnect yet. Until it arrives, you see the last status Pebl
            confirmed: <span className="font-medium">{statusLabel(hire.status, hire.firstName)}</span>. Next automatic retry in about{' '}
            {AUTO_RETRY_MS / 1000} seconds.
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
                  toast('Contract approved.')
                }}
              >
                Approve contract
              </Button>
            </div>
          )}
          {blocker?.code === 'deposit_unpaid' && (
            <div className="mt-3 flex items-center gap-2">
              <Button
                onClick={() => {
                  dispatch({ type: 'payDeposit' })
                  toast(`Deposit paid. Contract sent to ${hire.firstName}.`)
                }}
              >
                Pay deposit · {formatMoney(e.monthlyTotal, e.currency)}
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

      {hasReached(hire, 'sent_to_employee') && (
        <div className="mt-3">
          <ButtonLink to="/employee" variant="secondary" icon="phone">
            View as {hire.firstName}
          </ButtonLink>
        </div>
      )}

      <h3 className="mt-6 text-sm font-semibold text-slate-900">Timeline</h3>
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
                    {isCurrent && <span className="sr-only"> (current)</span>}
                  </span>
                  <span className="text-xs text-slate-500">
                    {at ? `${formatShortDate(at)}, ${timeOf(at)}` : isCurrent ? 'Now' : STATUS[s].expected}
                  </span>
                </div>
                {isCurrent && <p className="mt-0.5 text-xs text-slate-600">{statusDescription(s, hire.firstName)}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      {hire.status === 'cancelled' && <Callout tone="neutral" title="This hire was cancelled." />}

      {confirmCancel && (
        <div className="mt-4 rounded-theme border border-red-200 bg-red-50 p-4 text-sm">
          <p className="font-medium text-red-900">Cancel {hireName(hire)}'s hire?</p>
          <p className="mt-1 text-red-900">Pebl stops all work. If the contract was sent, {hire.firstName} is told it's withdrawn.</p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: 'cancel' })
                setConfirmCancel(false)
              }}
            >
              Yes, cancel hire
            </Button>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
              Keep hire
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  )
}

function timeOf(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(parseDate(iso)).toLowerCase()
}

export function NativeHireDrawer({ hire, onClose }: { hire: NativeHire; onClose: () => void }) {
  return (
    <Drawer title={hire.name} onClose={onClose}>
      <p className="text-sm text-slate-600">
        {hire.title} · {hire.city}, {countries[hire.country].name} · Starts {formatDate(hire.startDate)}
      </p>
      <div className="mt-5">
        <Callout tone={hire.owner === 'you' ? 'warning' : 'info'} title={hire.waiting}>
          Hired through your {hire.country} entity, using the standard HRConnect onboarding flow.
        </Callout>
      </div>
    </Drawer>
  )
}
