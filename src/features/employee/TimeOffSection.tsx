import { featureOn } from '../../config/flags'
import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { findPerson } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { RequestSync } from '../sync/SyncStatus'
import { balance, countWorkingDays, entitlement, legalFloor, leaveTypeLabel, portugalAccrualTip, validateRequest, type TimeOffRequest } from '../timeoff/requests'
import type { Hire } from '../tracker/status'
import { BackButton } from './Phone'
import { countryName, t, tp } from '../../i18n'

/** Maria's time off, in her Pebl view. Same requests Priya and Sam see in HRConnect. */
export function TimeOffSection({ hire, onBack }: { hire: Hire; onBack: () => void }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const [from, setFrom] = useState('2027-04-19')
  const [to, setTo] = useState('2027-04-23')
  const mine = state.timeOffRequests.filter((r) => r.personId === hire.id)
  const b = balance(hire, state.timeOffRequests)
  const ent = entitlement(hire)
  const days = countWorkingDays(from, to)
  const error = validateRequest(hire, state.timeOffRequests, from, to)
  const manager = findPerson(hire.managerId)!

  return (
    <div className="space-y-4 px-5 pb-8 pt-3">
      <BackButton onClick={onBack} />
      <h2 className="text-xl font-semibold text-slate-900">{t('nav.timeOff')}</h2>

      <section className="rounded-2xl bg-brand-50 p-4">
        <div className="text-sm text-brand-900">{t('to.available')}</div>
        <div className="text-3xl font-semibold text-slate-900">{tp('common.days', b.available)}</div>
        <div className="mt-1 text-xs text-slate-700">
          {t('to.ofYear', {
            days: ent.days,
            source: ent.source === 'policy' ? t('hire.fromPolicy') : t('profile.legalMin'),
            country: countryName(hire.country),
            floor: legalFloor(hire),
          })}
        </div>
      </section>

      <form
        className="space-y-3 rounded-2xl border border-slate-200 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (error) return
          dispatch({ type: 'requestTimeOff', from, to })
          toast(featureOn(state, 'time_off_sync') ? t('to.sentHr', { name: manager.name }) : t('to.emailed', { name: manager.name }))
        }}
      >
        <h3 className="font-semibold text-slate-900">{t('to.request')}</h3>
        <div>
          <label htmlFor="to-type" className="block text-sm font-medium text-slate-800">
            {t('to.type')}
          </label>
          <select id="to-type" className="mt-1 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-surface px-3 text-base">
            <option value="Annual leave">{leaveTypeLabel('Annual leave')}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="to-from" className="block text-sm font-medium text-slate-800">
              {t('to.firstDay')}
            </label>
            <input id="to-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block min-h-[48px] w-full rounded-xl border border-slate-300 px-2 text-sm" />
          </div>
          <div>
            <label htmlFor="to-to" className="block text-sm font-medium text-slate-800">
              {t('to.lastDay')}
            </label>
            <input id="to-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block min-h-[48px] w-full rounded-xl border border-slate-300 px-2 text-sm" />
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-sm">
          <div>
            <dt className="text-xs text-slate-600">{t('to.workingDays')}</dt>
            <dd className="font-semibold text-slate-900">{days}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{t('to.balanceNow')}</dt>
            <dd className="font-semibold text-slate-900">{b.available}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{t('to.after')}</dt>
            <dd className={`font-semibold ${b.available - days < 0 ? 'text-red-700' : 'text-slate-900'}`}>{b.available - days}</dd>
          </div>
        </dl>

        {error && (
          <p className="flex items-start gap-1.5 text-sm text-red-700" role="alert">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-950">
          <Icon name="lightbulb" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <span className="font-semibold">{t('to.tip')}</span> {portugalAccrualTip()}
          </span>
        </p>

        <button
          type="submit"
          disabled={!!error}
          className="min-h-[48px] w-full cursor-pointer rounded-xl bg-brand-700 text-base font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
        >
          {t('to.send', { name: manager.name.split(' ')[0] })}
        </button>
      </form>

      {mine.length > 0 && (
        <section>
          <h3 className="font-semibold text-slate-900">{t('to.yours')}</h3>
          <ul className="mt-2 space-y-2">
            {[...mine].reverse().map((r) => (
              <RequestRow key={r.id} r={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function RequestRow({ r }: { r: TimeOffRequest }) {
  const { dispatch } = useStore()
  const manager = findPerson(r.approverId)!
  const label =
    r.status === 'approved'
      ? r.payrollConfirmedAt
        ? t('to.confirmed')
        : t('to.approvedAwaitingPayroll', { name: manager.name.split(' ')[0] })
      : r.status === 'declined'
        ? t('to.declined')
        : t(r.channel === 'email' ? 'to.emailedTo' : 'to.waitingOn', { name: manager.name.split(' ')[0] })
  return (
    <li className="rounded-xl border border-slate-200 p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-medium text-slate-900">
            {t('profile.range', { from: formatDate(r.from), to: formatDate(r.to) })}
          </div>
          <div className="text-xs text-slate-600">
            {leaveTypeLabel(r.type)} · {tp('to.workingDaysCount', r.days)}
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
            r.status === 'approved' && r.payrollConfirmedAt ? 'bg-emerald-50 text-emerald-800' : r.status === 'approved' ? 'bg-sky-50 text-sky-900' : r.status === 'declined' ? 'bg-slate-100 text-slate-700' : 'bg-amber-50 text-amber-900'
          }`}
        >
          {label}
        </span>
      </div>
      {r.status === 'pending' && r.channel === 'email' && (
        <button
          type="button"
          onClick={() => dispatch({ type: 'decideTimeOff', id: r.id, approve: true })}
          className="mt-2 min-h-[40px] cursor-pointer rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-200"
        >
          {t('to.approvesEmail', { name: manager.name.split(' ')[0] })}
        </button>
      )}
      {r.channel === 'hrconnect' && r.status === 'approved' && <RequestSync request={r} />}
    </li>
  )
}
