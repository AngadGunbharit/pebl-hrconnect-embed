/**
 * Maria's view: what the new employee sees on her phone, inside Pebl's flow,
 * co-branded with Northwind Labs. Same hire and status machine as Priya's tracker.
 */
import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { statusDescription, statusLabel } from '../tracker/status'
import { Phone } from './Phone'

export function EmployeeView() {
  const { state } = useStore()
  const hire = state.hire

  return (
    <div className="flex min-h-full items-start justify-center gap-12 bg-slate-100 px-8 py-10">
      <aside className="w-72 pt-6">
        <Link to="/hiring?hire=current" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <Icon name="arrowLeft" className="h-4 w-4" /> Back to HRConnect
        </Link>
        <h1 className="mt-6 text-xl font-semibold text-slate-900">Maria's view</h1>
        <p className="mt-2 text-sm text-slate-600">
          What the new hire sees on her phone. It's Pebl's flow, branded as Northwind Labs. It shares one hire and one status
          with Priya's tracker.
        </p>
        <div className="mt-6 rounded-theme border border-slate-200 bg-surface p-4 text-sm">
          <div className="text-[17px] font-semibold text-slate-900">Status, shared with the tracker</div>
          <div className="mt-2 font-medium text-slate-900">{hire ? statusLabel(hire.status, hire.firstName) : 'No hire yet'}</div>
          {hire && <p className="mt-1 text-slate-600">{statusDescription(hire.status, hire.firstName)}</p>}
        </div>
      </aside>

      <div
        className="relative w-[390px] shrink-0 overflow-hidden rounded-[44px] border-[10px] border-[#1b1a17] bg-surface shadow-2xl dark:ring-1 dark:ring-slate-300"
        style={{ height: 800 }}
        aria-label="Maria's phone"
      >
        <div className="flex h-8 items-center justify-between bg-surface px-6 text-xs font-semibold text-slate-900" aria-hidden>
          <span>9:41</span>
          <span className="h-5 w-24 rounded-full bg-[#1b1a17]" />
          <span>5G</span>
        </div>
        <div className="h-[calc(100%-2rem)] overflow-y-auto">
          <Phone />
        </div>
      </div>
    </div>
  )
}
