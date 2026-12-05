import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../app/store'
import { Icon } from '../components/Icon'
import { useToast } from '../components/Toast'
import { Button, Drawer, Modal } from '../components/ui'
import flagsSource from '../config/flags.ts?raw'
import { FlagToggles } from '../features/settings/SettingsPage'
import { blockerFor, nextApprover, nextStatus, statusLabel } from '../features/tracker/status'
import { formatClock } from '../lib/dates'
import { DEMO_STEPS } from './seeds'

/** Presenter controls. Floating button bottom-right; the D key toggles the drawer. */
export function DemoControls() {
  const [open, setOpen] = useState(false)
  const [showConfig, setShowConfig] = useState(false)
  const { state, dispatch } = useStore()
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable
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
  const advanceHint = !hire
    ? 'No hire yet'
    : blocker
      ? `Blocked: ${blocker.label}`
      : approver
        ? `Next: approval by ${approver.role}`
        : next
          ? `Next: ${statusLabel(next, hire.firstName)}`
          : 'Nothing left to advance'

  const jump = (n: number) => {
    const step = DEMO_STEPS.find((s) => s.n === n)!
    dispatch({ type: 'load', state: step.build() })
    navigate(step.path)
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-30 flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-slate-800"
        aria-label="Open demo controls (D)"
      >
        <Icon name="play" className="h-4 w-4" /> Demo
        <kbd className="rounded bg-slate-700 px-1.5 text-[11px] font-medium">D</kbd>
      </button>

      {open && (
        <Drawer title="Demo controls" onClose={() => setOpen(false)} width="w-[400px]">
          <div className="space-y-6">
            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Clock</div>
              <div className="mt-1 text-sm font-medium text-slate-900">{formatClock(state.now)}</div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  icon="rotate"
                  onClick={() => {
                    dispatch({ type: 'reset' })
                    navigate('/')
                    setOpen(false)
                    toast('Demo reset to Monday, 9:04 am.', 'info')
                  }}
                >
                  Reset demo
                </Button>
                <Button
                  icon="fastForward"
                  disabled={!hire || (!next && !approver)}
                  onClick={() => {
                    dispatch({ type: 'advance' })
                  }}
                >
                  Advance time
                </Button>
              </div>
              <p className="mt-2 text-xs text-slate-600" role="status">
                {hire && `Now: ${statusLabel(hire.status, hire.firstName)}. `}
                {advanceHint}
              </p>
            </section>

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Integration</div>
              <div className="mt-2 flex items-center gap-2">
                <Button
                  variant="secondary"
                  icon="alert"
                  disabled={state.sync.failNext}
                  onClick={() => {
                    dispatch({ type: 'simulateSyncFailure', on: true })
                    toast('The next update from Pebl will fail to reach HRConnect.', 'info')
                  }}
                >
                  Simulate sync failure
                </Button>
                {state.sync.failNext && (
                  <Button variant="ghost" onClick={() => dispatch({ type: 'simulateSyncFailure', on: false })}>
                    Undo
                  </Button>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-600" role="status">
                {state.sync.failNext
                  ? 'Armed: the next status change will fail, then retry automatically after a few seconds.'
                  : 'Makes the next status change fail to reach HRConnect.'}
              </p>
            </section>

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Jump to step</div>
              <StepList steps={DEMO_STEPS.filter((s) => !s.branch)} onJump={jump} />
              <div className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Optional branches</div>
              <StepList steps={DEMO_STEPS.filter((s) => s.branch)} onJump={jump} />
            </section>

            <section>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Feature flags · Northwind Labs</div>
              <FlagToggles dense />
            </section>

            <Button variant="secondary" icon="code" onClick={() => setShowConfig(true)} className="w-full">
              Show config (flags.ts)
            </Button>
          </div>
        </Drawer>
      )}

      {showConfig && (
        <Modal title="src/config/flags.ts · three configuration layers" onClose={() => setShowConfig(false)} width="max-w-4xl">
          <pre className="max-h-[70vh] overflow-auto rounded-theme bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
            <code>{flagsSource}</code>
          </pre>
        </Modal>
      )}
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
            {s.pending && <span className="ml-auto text-[11px]">Next build</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}
