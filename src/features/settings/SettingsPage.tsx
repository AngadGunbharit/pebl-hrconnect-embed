import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Badge, Card, PageHeader, Toggle } from '../../components/ui'
import { countryConfig, customer, FLAG_META, partner, type FlagKey } from '../../config/flags'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { IntegrationsCard } from './IntegrationsCard'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Entitlements and features for Northwind Labs. Changes apply right away." />
      <div className="space-y-6">
        <Callout />
        <Entitlements />
        <IntegrationsCard />
        <div className="grid grid-cols-2 gap-6">
          <ApprovalRules />
          <PolicyDefaults />
        </div>
        <LayerSummary />
      </div>
    </>
  )
}

function Callout() {
  return (
    <div className="flex items-start gap-3 rounded-theme border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
      <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0" />
      <p>
        <span className="font-semibold">You set preferences above the legal floor, never below it.</span> Features decide what
        HRConnect offers. They never decide what is legal: that comes from each country's rules, kept up to date by Pebl.
      </p>
    </div>
  )
}

/** Shared with the demo drawer. */
export function FlagToggles({ dense = false }: { dense?: boolean }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const keys = Object.keys(FLAG_META) as FlagKey[]
  return (
    <ul className="divide-y divide-slate-100">
      {keys.map((key) => {
        const meta = FLAG_META[key]
        const licensed = partner.enabledModules.includes(key as never) || key === 'consultant_alerts'
        return (
          <li key={key} className={`flex items-center justify-between gap-4 ${dense ? 'py-2.5' : 'py-4'}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-medium text-slate-900 ${dense ? 'text-sm' : ''}`}>{meta.label}</span>
                {!dense && <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{key}</code>}
                {!meta.available && <Badge>Coming next</Badge>}
              </div>
              {!dense && <p className="mt-0.5 text-sm text-slate-600">{meta.description}</p>}
            </div>
            <Toggle
              label={meta.label}
              checked={state.flags[key]}
              disabled={!meta.available || !licensed}
              onChange={(value) => {
                dispatch({ type: 'setFlag', key, value })
                if (!dense) toast(`${meta.label} turned ${value ? 'on' : 'off'}.`)
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}

function Entitlements() {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Entitlements & features</h2>
        <span className="text-sm text-slate-600">Set by you · Northwind Labs</span>
      </div>
      <FlagToggles />
    </Card>
  )
}

function ApprovalRules() {
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-slate-900">Approval rules</h2>
      <p className="mt-1 text-sm text-slate-600">Your existing HRConnect rules. International hires follow them automatically.</p>
      {customer.approvalRules.map((rule) => (
        <div key={rule.id} className="mt-4 rounded-theme border border-slate-200 p-4 text-sm">
          <div className="font-medium text-slate-900">
            International hires over {formatMoney(rule.thresholdUsd, 'USD')} a year
          </div>
          <ol className="mt-2 flex items-center gap-2 text-slate-700">
            {rule.approvers.map((a, i) => (
              <li key={a.personId} className="flex items-center gap-2">
                {i > 0 && <Icon name="arrowRight" className="h-4 w-4 text-slate-400" />}
                {findPerson(a.personId)?.name} ({a.role})
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="mt-4 text-sm text-slate-600">Who can hire: {customer.whoCanHire.join(', ')}.</p>
    </Card>
  )
}

function PolicyDefaults() {
  const pt = countryConfig.PT.fields
  const floor = (id: string) => {
    const f = pt.find((x) => x.id === id)
    return f?.kind === 'number' ? f.min?.value : undefined
  }
  const cap = (id: string) => {
    const f = pt.find((x) => x.id === id)
    return f?.kind === 'number' ? f.max?.value : undefined
  }
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-slate-900">Company policy defaults</h2>
      <p className="mt-1 text-sm text-slate-600">Pre-filled on every hire, when local law allows. Example: Portugal.</p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
            <th scope="col" className="pb-2 font-semibold">Policy</th>
            <th scope="col" className="pb-2 font-semibold">Yours</th>
            <th scope="col" className="pb-2 font-semibold">Portugal law</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr>
            <td className="py-2 text-slate-700">Paid annual leave</td>
            <td className="py-2 font-medium">{customer.policyDefaults.annualLeaveDays} days</td>
            <td className="py-2 text-slate-600">At least {floor('annualLeaveDays')} days</td>
          </tr>
          <tr>
            <td className="py-2 text-slate-700">Probation</td>
            <td className="py-2 font-medium">{customer.policyDefaults.probationDays} days</td>
            <td className="py-2 text-slate-600">Up to {cap('probationDays')} days</td>
          </tr>
        </tbody>
      </table>
    </Card>
  )
}

function LayerSummary() {
  const selfServe = Object.values(countryConfig).filter((c) => c.mode === 'self_serve')
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-slate-900">Who sets what</h2>
      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <Layer title="HRConnect + Pebl" who="Set once, for every HRConnect customer" icon="building">
          Brand, enabled modules ({partner.enabledModules.length}), entry points ({partner.entryPoints.length}), support routing.
        </Layer>
        <Layer title="You" who="Self-serve, any time" icon="settings">
          Features above, approval rules, who can hire, policy defaults.
        </Layer>
        <Layer title="Pebl, per country" who="Never editable by customers" icon="shield">
          Required fields, legal limits, contract templates. Self-serve in {selfServe.map((c) => countries[c.code].name).join(', ')}.
          Assisted in Nigeria.
        </Layer>
      </div>
    </Card>
  )
}

function Layer({ title, who, icon, children }: { title: string; who: string; icon: 'building' | 'settings' | 'shield'; children: React.ReactNode }) {
  return (
    <div className="rounded-theme bg-slate-50 p-4">
      <div className="flex items-center gap-2 font-semibold text-slate-900">
        <Icon name={icon} className="h-4 w-4 text-brand-700" /> {title}
      </div>
      <div className="mt-0.5 text-xs text-slate-500">{who}</div>
      <p className="mt-2 text-slate-700">{children}</p>
    </div>
  )
}
