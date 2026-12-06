import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { awaitingPayroll, submissionBlocked, useStore } from '../app/store'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { Button, Drawer, FutureTag, Modal, Tabs, Toggle } from '../components/ui'
import { RELEASES, type Release } from '../config/flags'
import flagsSource from '../config/flags.ts?raw'
import harborSource from '../data/customers/harbor.ts?raw'
import northwindSource from '../data/customers/northwind.ts?raw'
import tesselSource from '../data/customers/tessel.ts?raw'
import { FlagToggles } from '../features/settings/SettingsPage'
import { blockerFor, nextApprover, nextStatus, statusLabel } from '../features/tracker/status'
import { formatClock } from '../lib/dates'
import { CUSTOMER_IDS, CUSTOMERS, type CustomerId } from '../data/customers'
import { DEMO_STEPS } from './seeds'
import { t } from '../i18n'

const PRESENT_KEY = 'hrconnect.presentation'

function readPresenting(): boolean {
  if (new URLSearchParams(window.location.search).get('present') === '1') return true
  try {
    return window.localStorage.getItem(PRESENT_KEY) === '1'
  } catch {
    return false
  }
}

/** Presenter controls. Floating button bottom-right; the D key toggles the drawer. */
export function DemoControls() {
  const [open, setOpen] = useState(false)
  // Presentation mode hides the floating button. The D key still opens the drawer.
  const [presenting, setPresenting] = useState(readPresenting)
  const present = (on: boolean) => {
    setPresenting(on)
    try {
      window.localStorage.setItem(PRESENT_KEY, on ? '1' : '0')
    } catch {
      // Private mode: the setting lasts until reload.
    }
    if (on) toast(t('demo.presentToast'), 'info')
  }
  const [showConfig, setShowConfig] = useState(false)
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'd' || e.key === 'D') setOpen((o) => !o)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Deep link: ?step=7 opens the demo at that step (backup for the presenter, and for screenshots).
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get('step'))
    const step = DEMO_STEPS.find((s) => s.n === n && !s.pending)
    if (step) {
      dispatch({ type: 'load', state: step.build() })
      navigate(step.path, { replace: true })
    }
    // Run once, on first load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hire = state.hire
  const next = hire ? nextStatus(hire) : null
  const approver = hire?.status === 'draft' ? nextApprover(hire) : undefined
  const blocker = hire ? blockerFor(hire) : null
  const needsActivation = submissionBlocked(state) === 'activation'
  const payroll = awaitingPayroll(state)[0]
  const canAdvance = !!hire && (!!payroll || (hire.status === 'draft' ? !needsActivation : !!next))
  const advanceHint = !hire
    ? t('demo.noHire')
    : payroll
      ? t('demo.nextPayroll', { name: hire.firstName })
      : needsActivation
        ? t('demo.needsActivation')
        : blocker
          ? t('demo.blocked', { label: blocker.label })
          : approver
            ? t('demo.nextApproval', { role: approver.role })
            : hire.status === 'draft'
              ? t('demo.nextSubmit')
              : next
                ? t('demo.next', { status: statusLabel(next, hire.firstName) })
                : t('demo.nothingLeft')

  const jump = (n: number) => {
    const step = DEMO_STEPS.find((s) => s.n === n)!
    dispatch({ type: 'load', state: step.build() })
    navigate(step.path)
    setOpen(false)
  }

  return (
    <>
      {!presenting && (
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-30 flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-50 shadow-lg hover:bg-slate-800"
        aria-label={t('demo.open')}
      >
        <Icon name="play" className="h-4 w-4" /> {t('demo.button')}
        <kbd className="rounded bg-slate-700 px-1.5 text-xs font-medium">D</kbd>
      </button>
      )}

      {open && (
        <Drawer title={t('demo.title')} onClose={() => setOpen(false)} width="w-[400px]">
          <div className="space-y-6">
            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.clock')}</div>
              <div className="mt-1 text-sm font-medium text-slate-900">{formatClock(state.now)}</div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  icon="rotate"
                  onClick={() => {
                    dispatch({ type: 'reset' })
                    navigate('/')
                    setOpen(false)
                    toast(t('demo.resetToast'), 'info')
                  }}
                >
                  {t('demo.reset')}
                </Button>
                <Button
                  icon="fastForward"
                  disabled={!canAdvance}
                  onClick={() => {
                    dispatch({ type: 'advance' })
                  }}
                >
                  {t('demo.advance')}
                </Button>
              </div>
              <p className="mt-2 text-xs text-slate-600" role="status">
                {hire && t('demo.now', { status: statusLabel(hire.status, hire.firstName) })}
                {advanceHint}
              </p>
            </section>

            <section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.presentation')}</div>
                  <p className="mt-0.5 text-xs text-slate-600">{t('demo.presentationHint')}</p>
                </div>
                <Toggle label={t('demo.presentation')} checked={presenting} onChange={present} />
              </div>
            </section>

            <CustomerPicker onSwitch={() => setOpen(false)} />

            <ReleasePicker />

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.integration')}</div>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  variant="secondary"
                  icon="alert"
                  disabled={state.sync.failNext}
                  onClick={() => {
                    dispatch({ type: 'simulateSyncFailure', on: true })
                    toast(t('demo.failToast'), 'info')
                  }}
                >
                  {t('demo.simulate')}
                </Button>
                {state.sync.failNext && (
                  <Button variant="ghost" onClick={() => dispatch({ type: 'simulateSyncFailure', on: false })}>
                    {t('demo.undo')}
                  </Button>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-600" role="status">
                {state.sync.failNext
                  ? t('demo.armed')
                  : t('demo.failHint')}
              </p>
            </section>

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.jump')}</div>
              <StepList steps={DEMO_STEPS.filter((s) => !s.branch)} onJump={jump} />
              <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.branches')}</div>
              <StepList steps={DEMO_STEPS.filter((s) => s.branch)} onJump={jump} />
            </section>

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.flags')}</div>
              <FlagToggles dense group="mvp" />
              <div className="mt-2 text-xs font-medium text-slate-500">{t('settings.concepts')}</div>
              <FlagToggles dense group="concept" />
            </section>

            <Button variant="secondary" icon="code" onClick={() => setShowConfig(true)} className="w-full">
              {t('demo.showConfig')}
            </Button>
          </div>
        </Drawer>
      )}

      {showConfig && <ConfigSource onClose={() => setShowConfig(false)} />}
    </>
  )
}

function StepList({ steps, onJump }: { steps: typeof DEMO_STEPS; onJump: (n: number) => void }) {
  return (
    <ol className="mt-2 grid grid-cols-1 gap-1">
      {steps.map((s) => (
        <li key={s.n}>
          <button
            type="button"
            disabled={s.pending}
            onClick={() => onJump(s.n)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-theme px-2 py-1.5 text-left text-sm text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
              {s.n}
            </span>
            {s.label}
            {s.pending && <span className="ml-auto text-xs">{t('demo.nextBuild')}</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}

const CUSTOMER_SOURCE: Record<CustomerId, string> = { northwind: northwindSource, harbor: harborSource, tessel: tesselSource }

/** The configuration files: the shared layers (flags.ts) and the active customer's profile. */
function ConfigSource({ onClose }: { onClose: () => void }) {
  const { state } = useStore()
  const [file, setFile] = useState<'flags' | 'customer'>('flags')
  return (
    <Modal title={t('demo.configTitle')} onClose={onClose} width="max-w-4xl">
      <Tabs
        label={t('demo.configTitle')}
        active={file}
        onChange={setFile}
        tabs={[
          { id: 'flags', label: 'src/config/flags.ts' },
          { id: 'customer', label: `src/data/customers/${state.customerId}.ts` },
        ]}
      />
      <pre className="mt-3 max-h-[65vh] overflow-auto rounded-theme bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        <code>{file === 'flags' ? flagsSource : CUSTOMER_SOURCE[state.customerId]}</code>
      </pre>
    </Modal>
  )
}

/**
 * Which customer (tenant) the demo runs as. Switching resets the demo for that customer and opens
 * its configuration: approvals, onboarding and policies change; country rules and contracts don't.
 */
function CustomerPicker({ onSwitch }: { onSwitch: () => void }) {
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <section>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.customer')}</div>
      <div role="radiogroup" aria-label={t('demo.customer')} className="mt-2 grid grid-cols-3 gap-1 rounded-theme bg-slate-100 p-1">
        {CUSTOMER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={state.customerId === id}
            onClick={() => {
              if (id === state.customerId) return
              dispatch({ type: 'reset', customer: id })
              navigate('/settings/configuration')
              onSwitch()
              toast(t('demo.customerToast', { name: CUSTOMERS[id].name }), 'info')
            }}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-xs font-medium leading-tight ${
              state.customerId === id ? 'bg-surface text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {CUSTOMERS[id].name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-600">{t('demo.customerHint')}</p>
    </section>
  )
}

/**
 * Which release the prototype shows. M3 is the complete MVP; M4 to M6 unlock future concepts.
 * Separate from the customer's entitlements: a concept still needs its flag turned on.
 */
function ReleasePicker() {
  const { state, dispatch } = useStore()
  return (
    <section>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('demo.release')}</div>
      <div role="radiogroup" aria-label={t('demo.release')} className="mt-2 grid grid-cols-4 gap-1 rounded-theme bg-slate-100 p-1">
        {RELEASES.map((r: Release) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={state.release === r}
            onClick={() => dispatch({ type: 'setRelease', release: r })}
            className={`cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium ${
              state.release === r ? 'bg-surface text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-600" role="status">
        {state.release === 'M3' ? t('demo.releaseMvp') : t('demo.releaseConcept', { release: state.release })}{' '}
        {state.release !== 'M3' && <FutureTag />}
      </p>
    </section>
  )
}
