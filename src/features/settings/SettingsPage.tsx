import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Badge, Card, FutureTag, PageHeader, Toggle } from '../../components/ui'
import { countryConfig, customer, FLAG_META, ONBOARDING_TEMPLATES, partner, releaseIncludes, type FlagKey, type TemplateId } from '../../config/flags'
import { companyTasks, EMPLOYEE_TASKS, pinTemplate, templateName } from '../employee/tasks'
import { countries } from '../../data/countries'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { IntegrationsCard } from './IntegrationsCard'
import { countryName, t, tp } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

export function SettingsPage() {
  return (
    <>
      <PageHeader title={t('nav.settings')} subtitle={t('settings.subtitle')} />
      <div className="space-y-6">
        <Callout />
        <Entitlements />
        <OnboardingTemplates />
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
        <span className="font-semibold">{t('settings.floorTitle')}</span> {t('settings.floorBody')}
      </p>
    </div>
  )
}

/** Shared with the demo drawer. `group` picks MVP features or future concepts. */
export function FlagToggles({ dense = false, group }: { dense?: boolean; group?: 'mvp' | 'concept' }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const keys = (Object.keys(FLAG_META) as FlagKey[]).filter((k) => !group || FLAG_META[k].concept === (group === 'concept'))
  return (
    <ul className="divide-y divide-slate-100">
      {keys.map((key) => {
        const meta = FLAG_META[key]
        const licensed = partner.enabledModules.includes(key)
        // A future concept is offered only when the presenter shows its release. Separate from the customer's flag.
        const inRelease = releaseIncludes(state.release, meta.release)
        return (
          <li key={key} className={`flex items-center justify-between gap-4 ${dense ? 'py-2.5' : 'py-4'}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-medium text-slate-900 ${dense ? 'text-sm' : ''}`}>{meta.label}</span>
                {!dense && <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{key}</code>}
                {key === 'time_off_sync' && <Badge tone="brand">{t('settings.rollout')}</Badge>}
                {meta.concept && <FutureTag release={meta.release} />}
                {!meta.available && <Badge>{t('settings.comingNext')}</Badge>}
              </div>
              {!dense && <p className="mt-0.5 text-sm text-slate-600">{meta.description}</p>}
              {!dense && meta.concept && meta.available && !inRelease && (
                <p className="mt-0.5 text-xs text-slate-500">{t('settings.notInRelease', { release: meta.release })}</p>
              )}
            </div>
            <Toggle
              label={meta.label}
              checked={state.flags[key] && inRelease}
              disabled={!meta.available || !licensed || !inRelease}
              onChange={(value) => {
                dispatch({ type: 'setFlag', key, value })
                if (!dense) toast(t(value ? 'settings.turnedOn' : 'settings.turnedOff', { name: meta.label }))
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
        <h2 className="text-lg font-semibold text-slate-900">{t('settings.entitlements')}</h2>
        <span className="text-sm text-slate-600">{t('settings.setByYou')}</span>
      </div>
      <FlagToggles group="mvp" />
      <div className="mt-4 border-t border-slate-200 pt-4">
        <h3 className="text-sm font-semibold text-slate-900">{t('settings.concepts')}</h3>
        <p className="mt-0.5 text-sm text-slate-600">{t('settings.conceptsBody')}</p>
        <FlagToggles group="concept" />
      </div>
    </Card>
  )
}

/** The customer's versioned onboarding checklist. Runs beside Pebl's employment tasks, never instead of them. */
function OnboardingTemplates() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const current = state.onboardingTemplate
  const tasks = companyTasks(pinTemplate(current))
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t('settings.onboarding')}</h2>
          <p className="mt-1 text-sm text-slate-600">{t('settings.onboardingBody')}</p>
        </div>
        <span className="shrink-0 text-sm text-slate-600">{t('settings.setByYou')}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-6">
        <div>
          <label htmlFor="template" className="block text-sm font-medium text-slate-800">
            {t('settings.template')}
          </label>
          <select
            id="template"
            value={current}
            onChange={(e) => {
              const id = e.target.value as TemplateId
              dispatch({ type: 'setOnboardingTemplate', template: id })
              toast(t('settings.templateSet', { name: templateName(id), version: ONBOARDING_TEMPLATES[id].version }))
            }}
            className="mt-1.5 block min-h-[40px] w-full cursor-pointer rounded-theme border border-slate-300 bg-surface px-3 text-sm"
          >
            {(Object.keys(ONBOARDING_TEMPLATES) as TemplateId[]).map((id) => (
              <option key={id} value={id}>
                {t('settings.templateOption', { name: templateName(id), version: ONBOARDING_TEMPLATES[id].version })}
              </option>
            ))}
          </select>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
            {tasks.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2">
                <span>{x.label}</span>
                <span className="text-xs text-slate-500">{t(`ctask.ownerRole.${x.owner}` as MessageKey)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">{t('settings.templateRepin')}</p>
        </div>
        <div className="rounded-theme bg-slate-50 p-4 text-sm">
          <div className="flex items-center gap-2 font-medium text-slate-900">
            <Icon name="lock" className="h-4 w-4 text-slate-600" /> {t('settings.statutory')}
          </div>
          <ul className="mt-2 space-y-1 text-slate-700">
            {EMPLOYEE_TASKS.map((x) => (
              <li key={x.id}>{x.label}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-600">{t('settings.statutoryBody')}</p>
        </div>
      </div>
    </Card>
  )
}

function ApprovalRules() {
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-slate-900">{t('settings.approvalRules')}</h2>
      <p className="mt-1 text-sm text-slate-600">{t('settings.approvalBody')}</p>
      {customer.approvalRules.map((rule) => (
        <div key={rule.id} className="mt-4 rounded-theme border border-slate-200 p-4 text-sm">
          <div className="font-medium text-slate-900">
            {t('settings.ruleOver', { amount: formatMoney(rule.thresholdUsd, 'USD') })}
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
      <p className="mt-4 text-sm text-slate-600">{t('settings.whoCanHire', { roles: customer.whoCanHire.join(', ') })}</p>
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
      <h2 className="text-lg font-semibold text-slate-900">{t('settings.policyTitle')}</h2>
      <p className="mt-1 text-sm text-slate-600">{t('settings.policyBody')}</p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-xs font-medium text-slate-600">
            <th scope="col" className="pb-2 font-semibold">{t('settings.col.policy')}</th>
            <th scope="col" className="pb-2 font-semibold">{t('settings.col.yours')}</th>
            <th scope="col" className="pb-2 font-semibold">{t('settings.col.law', { country: countryName('PT') })}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr>
            <td className="py-2 text-slate-700">{t('field.leave.label')}</td>
            <td className="py-2 font-medium">{tp('common.days', customer.policyDefaults.annualLeaveDays)}</td>
            <td className="py-2 text-slate-600">{t('settings.atLeast', { days: tp('common.days', floor('annualLeaveDays') ?? 0) })}</td>
          </tr>
          <tr>
            <td className="py-2 text-slate-700">{t('profile.probation')}</td>
            <td className="py-2 font-medium">{tp('common.days', customer.policyDefaults.probationDays)}</td>
            <td className="py-2 text-slate-600">{t('settings.upTo', { days: tp('common.days', cap('probationDays') ?? 0) })}</td>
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
      <h2 className="text-lg font-semibold text-slate-900">{t('settings.whoSets')}</h2>
      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <Layer title={t('settings.layer1')} who={t('settings.layer1Who')} icon="building">
          {t('settings.layer1Body', { modules: partner.enabledModules.length, entries: partner.entryPoints.length })}
        </Layer>
        <Layer title={t('settings.layer2')} who={t('settings.layer2Who')} icon="settings">
          {t('settings.layer2Body')}
        </Layer>
        <Layer title={t('settings.layer3')} who={t('settings.layer3Who')} icon="shield">
          {t('settings.layer3Body', { countries: selfServe.map((c) => countries[c.code].name).join(', '), assisted: countryName('NG') })}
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
