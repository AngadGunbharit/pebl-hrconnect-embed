import { useState } from 'react'
import { useStore } from '../../app/store'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/Toast'
import { Badge, Button, Card, PageHeader, SharedTag, Tabs } from '../../components/ui'
import { customer } from '../../config/flags'
import { company } from '../../data/company'
import { CUSTOMERS } from '../../data/customers'
import { findPerson } from '../../data/people'
import { formatDate } from '../../lib/dates'
import { taskLabel, templateName } from '../employee/tasks'
import { draftChange, type ChangeDraft } from './changeRequest'
import { configurationOf, documentsOf, SHARED_CAPABILITIES } from './configModel'
import { SettingsNav } from './SettingsNav'
import { t, tp } from '../../i18n'
import type { MessageKey } from '../../i18n/en'

type Tab = 'requirements' | 'configuration' | 'mappings' | 'decisions' | 'tests'

/**
 * Implementation context: everything specific to this customer, written down.
 * The documents are the customer's own working papers, kept in English like names and titles.
 */
export function ImplementationPage() {
  const { state } = useStore()
  const [tab, setTab] = useState<Tab>('requirements')
  const config = configurationOf(state)
  const tabs: { id: Tab; label: string }[] = (['requirements', 'configuration', 'mappings', 'decisions', 'tests'] as Tab[]).map((id) => ({
    id,
    label: t(`impl.tab.${id}` as MessageKey),
  }))

  return (
    <>
      <PageHeader title={t('nav.settings')} subtitle={t('impl.subtitle', { company: company.name })} />
      <SettingsNav />
      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-6">
        <Card className="min-w-0 p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">{t('impl.heading', { company: company.name })}</h2>
            <Badge tone="brand">{t('config.version', { version: config.version })}</Badge>
          </div>
          <div className="mt-4">
            <Tabs tabs={tabs} active={tab} onChange={setTab} label={t('impl.title')} />
          </div>
          <div role="tabpanel" className="pt-5">
            {tab === 'requirements' && <Requirements />}
            {tab === 'configuration' && <Summary />}
            {tab === 'mappings' && <Mappings />}
            {tab === 'decisions' && <Decisions />}
            {tab === 'tests' && <Tests />}
          </div>
        </Card>
        <div className="space-y-6">
          <ChangeRequest />
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900">{t('impl.tab.history')}</h2>
            <div className="mt-4">
              <History />
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

function Requirements() {
  const { state } = useStore()
  return (
    <ul className="space-y-3 text-sm">
      {documentsOf(state).requirements.map((r) => (
        <li key={r.id} className="flex gap-3">
          <code className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{r.id}</code>
          <span className="text-slate-800">{r.text}</span>
        </li>
      ))}
    </ul>
  )
}

/** A readable summary of the live version, built from the same model as Settings → Configuration. */
function Summary() {
  const { state } = useStore()
  const config = configurationOf(state)
  const step = config.steps[0]
  return (
    <div className="space-y-5 text-sm">
      <section>
        <h3 className="font-semibold text-slate-900">{t('config.approvals')}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
          {customer.approvalRules.map((r) => (
            <li key={r.id}>
              {r.description} ({r.approvers.map((a) => `${a.role}: ${findPerson(a.personId)?.name}`).join(' → ')})
            </li>
          ))}
          {step && <li>{CUSTOMERS[state.customerId].change.adds.requirement.text}</li>}
        </ul>
      </section>
      <section>
        <h3 className="font-semibold text-slate-900">
          {t('config.onboarding')} · {templateName(state.onboardingTemplate)}
        </h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
          {config.tasks.map((x) => (
            <li key={x.id}>
              {taskLabel(x.id)} · {t(`ctask.ownerRole.${x.owner}` as MessageKey)} · {t('config.day', { day: x.dueDay })}
              {x.department && ` · ${t('config.onlyDept', { department: x.department })}`}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="font-semibold text-slate-900">{t('config.policies')}</h3>
        <p className="mt-2 text-slate-700">
          {t('field.leave.label')}: {tp('common.days', config.leaveDays)}
        </p>
      </section>
      <section className="rounded-theme bg-slate-50 p-4">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          {t('config.shared')} <SharedTag />
        </h3>
        <p className="mt-1 text-slate-700">{SHARED_CAPABILITIES.map((id) => t(`shared.${id}` as MessageKey)).join(' · ')}</p>
      </section>
    </div>
  )
}

function Mappings() {
  const { state } = useStore()
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-slate-600">
          <th scope="col" className="pb-2 font-semibold">{t('impl.col.hrconnect')}</th>
          <th scope="col" className="pb-2 font-semibold">{t('impl.col.pebl')}</th>
          <th scope="col" className="pb-2 font-semibold">{t('impl.col.owner')}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {CUSTOMERS[state.customerId].docs.mappings.map((m) => (
          <tr key={m.hrconnect}>
            <td className="py-2 text-slate-900">{m.hrconnect}</td>
            <td className="py-2">
              <code className="text-xs text-slate-700">{m.pebl}</code>
            </td>
            <td className="py-2 text-slate-700">{m.owner}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Decisions() {
  const { state } = useStore()
  return (
    <ol className="space-y-4 text-sm">
      {[...documentsOf(state).decisions].reverse().map((d) => (
        <li key={d.what} className="border-l-2 border-slate-200 pl-4">
          <div className="text-xs text-slate-500">{formatDate(d.date)}</div>
          <div className="mt-0.5 font-medium text-slate-900">{d.what}</div>
          <div className="mt-0.5 text-slate-700">
            <span className="text-slate-500">{t('impl.why')}</span> {d.why}
          </div>
          <div className="mt-0.5 text-slate-700">
            <span className="text-slate-500">{t('impl.approvedBy')}</span> {d.approvedBy}
          </div>
        </li>
      ))}
    </ol>
  )
}

function Tests() {
  const { state } = useStore()
  const tests = documentsOf(state).tests
  return (
    <>
      <p className="mb-3 text-xs text-slate-600">{t('impl.testsSummary', { passed: tests.filter((x) => x.pass).length, total: tests.length })}</p>
      <ul className="space-y-2 text-sm">
        {tests.map((x) => (
          <li key={x.id} className="flex items-start gap-3">
            <Badge tone={x.pass ? 'success' : 'warning'} icon={x.pass ? 'check' : 'alert'}>
              {x.pass ? t('impl.pass') : t('impl.fail')}
            </Badge>
            <code className="shrink-0 pt-0.5 text-xs text-slate-600">{x.id}</code>
            <span className="text-slate-800">{x.text}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Change history: one entry per configuration version, newest first. */
function History() {
  const { state } = useStore()
  return (
    <ol className="space-y-3 text-sm">
      {[...documentsOf(state).history].reverse().map((v, i) => (
        <li key={v.version} className={`rounded-theme border p-4 ${i === 0 && v.version !== 'v1.0' ? 'border-brand-200 bg-brand-50/50' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold text-slate-900">
              {v.version}
              {i === 0 && <Badge tone="brand">{t('impl.live')}</Badge>}
            </span>
            <span className="text-xs text-slate-500">{formatDate(v.date)}</span>
          </div>
          <ul className="mt-2 list-disc pl-5 text-slate-800">
            {v.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-slate-500">{t('impl.approvedBy')}</dt>
            <dd className="text-slate-700">{v.approvedBy}</dd>
            <dt className="text-slate-500">{t('impl.testsRan')}</dt>
            <dd className="text-slate-700">{v.tests.join(', ')}</dd>
          </dl>
        </li>
      ))}
    </ol>
  )
}

// ── Request a change (simulated) ─────────────────────────────

function ChangeRequest() {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const profile = CUSTOMERS[state.customerId]
  const [text, setText] = useState(profile.change.prompt)
  const [draft, setDraft] = useState<ChangeDraft | null>(null)
  const applied = state.appliedChanges.some((c) => c.id === profile.change.id)
  const legalExample = t('change.legalExample')

  const submit = (value = text) => {
    setText(value)
    setDraft(draftChange(value, profile, applied))
  }

  return (
    <Card className="p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
        <Icon name="message" className="h-4 w-4" /> {t('change.title')}
      </h2>
      <p className="mt-2 rounded-theme bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">{t('change.simulated')}</p>
      <label htmlFor="change-request" className="mt-4 block text-sm font-medium text-slate-800">
        {t('change.label')}
      </label>
      <textarea
        id="change-request"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setDraft(null)
        }}
        rows={3}
        className="mt-1.5 block w-full rounded-theme border border-slate-300 bg-surface px-3 py-2 text-sm"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button icon="lightbulb" onClick={() => submit()} disabled={!text.trim()}>
          {t('change.draft')}
        </Button>
        <Button variant="ghost" onClick={() => submit(legalExample)}>
          {t('change.tryLegal')}
        </Button>
      </div>
      {draft && <DraftResult draft={draft} applied={applied} onApprove={(id) => {
        dispatch({ type: 'approveChange', id })
        toast(t('change.approvedToast'))
        setDraft(null)
      }} />}
    </Card>
  )
}

function DraftResult({ draft, applied, onApprove }: { draft: ChangeDraft; applied: boolean; onApprove: (id: string) => void }) {
  const { state } = useStore()
  if (draft.kind === 'refused')
    return (
      <div role="alert" className="mt-5 rounded-theme border border-red-200 bg-red-50 p-4 text-sm text-red-900">
        <div className="flex items-center gap-2 font-semibold">
          <Icon name="shield" className="h-4 w-4" /> {t('change.refused')}
        </div>
        <p className="mt-1">{draft.reason}</p>
        <p className="mt-2 flex items-center gap-2 text-xs">
          {t('change.nothingChanged')} <SharedTag />
        </p>
      </div>
    )
  if (draft.kind === 'unmatched')
    return (
      <p role="status" className="mt-5 rounded-theme bg-slate-50 p-4 text-sm text-slate-700">
        {t('change.unmatched')}
      </p>
    )
  if (draft.kind === 'already')
    return (
      <p role="status" className="mt-5 rounded-theme bg-slate-50 p-4 text-sm text-slate-700">
        {t('change.already', { version: configurationOf(state).version })}
      </p>
    )

  const c = draft.change
  return (
    <div className="mt-5 space-y-4 text-sm" role="status">
      <Step n={1} title={t('change.reuse')}>
        <p className="text-slate-800">{c.reuse}</p>
      </Step>
      <Step n={2} title={t('change.proposed')}>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-theme bg-slate-50 p-2">
            <div className="font-semibold text-slate-600">{t('change.before')}</div>
            <ul className="mt-1 space-y-1 text-slate-800">
              {c.before.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-theme bg-brand-50 p-2">
            <div className="font-semibold text-brand-800">{t('change.after')}</div>
            <ul className="mt-1 space-y-1 text-slate-800">
              {c.after.map((x) => (
                <li key={x} className={x.startsWith('+') ? 'font-semibold text-brand-800' : ''}>
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Step>
      <Step n={3} title={t('change.impact')}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-slate-500">{t('change.screens')}</dt>
          <dd className="text-slate-800">{c.impact.screens.join(' · ')}</dd>
          <dt className="text-slate-500">{t('change.integrations')}</dt>
          <dd className="text-slate-800">{c.impact.integrations.join(' · ')}</dd>
          <dt className="text-slate-500">{t('change.others')}</dt>
          <dd className="font-semibold text-slate-900">{c.impact.otherCustomers}</dd>
        </dl>
      </Step>
      <Step n={4} title={t('change.tests')}>
        <ul className="space-y-1 text-xs text-slate-800">
          {c.tests.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Step>
      <Step n={5} title={t('change.docs')}>
        <p className="text-xs text-slate-800">{c.docs.join(' · ')}</p>
      </Step>
      <div className="flex items-center gap-3 border-t border-slate-200 pt-4">
        <Button icon="check" disabled={applied} onClick={() => onApprove(c.id)}>
          {t('change.approve')}
        </Button>
        <span className="text-xs text-slate-600">{t('change.approveNote', { name: c.adds.decision.approvedBy })}</span>
      </div>
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[11px] text-slate-700">{n}</span>
        {title}
      </h3>
      {children}
    </section>
  )
}
