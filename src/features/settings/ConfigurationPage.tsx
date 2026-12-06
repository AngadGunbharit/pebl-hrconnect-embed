import { Link } from 'react-router-dom'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { Avatar, Badge, Card, FutureTag, PageHeader, SharedTag } from '../../components/ui'
import { customer, type TemplateTask } from '../../config/flags'
import { company } from '../../data/company'
import { CUSTOMERS } from '../../data/customers'
import { findPerson } from '../../data/people'
import { formatMoney } from '../../lib/money'
import { taskLabel, templateName } from '../employee/tasks'
import { configurationOf, SHARED_CAPABILITIES } from './configModel'
import { SettingsNav } from './SettingsNav'
import { countryName, t, tp } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

/** Settings → Configuration: the customer's workflow on one page, on top of Pebl's shared core. */
export function ConfigurationPage() {
  const { state } = useStore()
  const config = configurationOf(state)
  return (
    <>
      <PageHeader title={t('nav.settings')} subtitle={t('config.subtitle')} />
      <SettingsNav />
      <div className="space-y-6">
        <Card className="flex items-center justify-between gap-6 p-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{company.name}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {t('config.meta', { industry: company.industry, people: tp('people.count', company.headcount, { count: company.headcount.toLocaleString() }) })}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge tone="brand">{t('config.version', { version: config.version })}</Badge>
            <Link to="/settings/implementation" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
              {t('config.implLink')} <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </div>
        </Card>

        <SharedPanel />

        <div className="grid grid-cols-2 gap-6">
          <ApprovalPanel changedIn={config.changedIn} />
          <OnboardingPanel tasks={config.tasks} changedIn={config.changedIn} />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Card className="p-6">
            <PanelTitle title={t('config.policies')} />
            <div className="mt-4 flex items-baseline justify-between gap-4 text-sm">
              <span className="text-slate-700">{t('field.leave.label')}</span>
              <span className="font-semibold text-slate-900">{tp('common.days', config.leaveDays)}</span>
            </div>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              {t('config.leaveFloor', { days: tp('common.days', config.leaveFloor), country: countryName('PT') })} <SharedTag />
            </p>
          </Card>
          <LearningPanel />
        </div>
      </div>
    </>
  )
}

function PanelTitle({ n, title, aside }: { n?: number; title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        {n && <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{n}</span>}
        {title}
      </h2>
      {aside}
    </div>
  )
}

/** Panel 1: what Pebl owns. Identical for every customer, and locked. */
export function SharedPanel() {
  return (
    <Card className="bg-slate-50 p-6">
      <PanelTitle n={1} title={t('config.shared')} aside={<SharedTag />} />
      <ul className="mt-4 grid grid-cols-4 gap-3">
        {SHARED_CAPABILITIES.map((id) => (
          <li key={id} className="rounded-theme border border-slate-200 bg-surface p-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-slate-900">
              <Icon name="lock" className="h-4 w-4 text-slate-500" />
              {t(`shared.${id}` as MessageKey)}
            </div>
            <p className="mt-1 text-xs text-slate-600">{t(`shared.${id}.body` as MessageKey)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-600">{t('config.sharedFoot')}</p>
    </Card>
  )
}

/** Panel 2: the approval chain, step by step, with the rule that triggers it. */
function ApprovalPanel({ changedIn }: { changedIn?: string }) {
  const { state } = useStore()
  const change = CUSTOMERS[state.customerId].change
  const step = configurationOf(state).steps[0]
  return (
    <Card className="p-6">
      <PanelTitle n={2} title={t('config.approvals')} />
      <ul className="mt-4 space-y-4">
        {customer.approvalRules.map((rule) => (
          <li key={rule.id} className="rounded-theme border border-slate-200 p-4">
            <p className="text-sm text-slate-700">
              <span className="font-medium text-slate-900">{t('config.when')}</span> {rule.description}
            </p>
            <Chain people={rule.approvers} />
          </li>
        ))}
        {step && (
          <li className="rounded-theme border border-brand-200 bg-brand-50/50 p-4">
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <span className="font-medium text-slate-900">{t('config.when')}</span> {change.adds.requirement.text}
              {changedIn && <Badge tone="brand">{changedIn}</Badge>}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {t('config.extraStep', { department: step.department, amount: formatMoney(step.minUsd, 'USD'), role: t(step.roleKey) })}
            </p>
          </li>
        )}
      </ul>
    </Card>
  )
}

function Chain({ people }: { people: { personId: string; role: string }[] }) {
  return (
    <ol className="mt-3 flex flex-wrap items-center gap-2" aria-label={t('appr.chain')}>
      {people.map((a, i) => {
        const p = findPerson(a.personId)
        return (
          <li key={a.personId} className="flex items-center gap-2">
            {i > 0 && <Icon name="arrowRight" className="h-4 w-4 text-slate-400" />}
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-surface py-1 pl-1 pr-3 text-sm">
              <Avatar name={p?.name ?? ''} size="sm" />
              <span>
                <span className="font-medium text-slate-900">{a.role}</span> <span className="text-slate-600">· {p?.name}</span>
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** Panel 3: the company onboarding template, with owner and due day. */
function OnboardingPanel({ tasks, changedIn }: { tasks: (TemplateTask & { added?: boolean })[]; changedIn?: string }) {
  const { state } = useStore()
  return (
    <Card className="p-6">
      <PanelTitle n={3} title={t('config.onboarding')} aside={<span className="text-sm text-slate-600">{templateName(state.onboardingTemplate)}</span>} />
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-600">
            <th scope="col" className="pb-2 font-semibold">{t('config.col.task')}</th>
            <th scope="col" className="pb-2 font-semibold">{t('config.col.owner')}</th>
            <th scope="col" className="pb-2 text-right font-semibold">{t('config.col.due')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((x) => (
            <tr key={x.id}>
              <td className="py-2 text-slate-900">
                {taskLabel(x.id)}
                {x.department && <span className="ml-1 text-xs text-slate-500">({t('config.onlyDept', { department: x.department })})</span>}
                {x.added && changedIn && (
                  <span className="ml-2">
                    <Badge tone="brand">{changedIn}</Badge>
                  </span>
                )}
              </td>
              <td className="py-2 text-slate-700">{t(`ctask.ownerRole.${x.owner}` as MessageKey)}</td>
              <td className="py-2 text-right text-slate-700">{t('config.day', { day: x.dueDay })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-600">
        {t('config.statutoryNote')} <SharedTag />
      </p>
    </Card>
  )
}

/** Panel 4: the customer's learning system. A future concept. */
function LearningPanel() {
  const { state } = useStore()
  return (
    <Card className="p-6">
      <PanelTitle n={4} title={t('config.learning')} aside={<FutureTag />} />
      <p className="mt-4 text-sm font-medium text-slate-900">{t(CUSTOMERS[state.customerId].learning)}</p>
      <p className="mt-1 text-sm text-slate-600">{t('config.learningBody')}</p>
    </Card>
  )
}
