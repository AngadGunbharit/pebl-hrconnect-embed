/**
 * State checks for the demo: run with `npm test`.
 * They drive the same reducer the screens use, so a pass here means the rules hold in the app.
 */
import { configVersion, effectiveFlags, initialState, reducer, type Action, type DemoState } from '../src/app/store'
import { countryConfig, customer } from '../src/config/flags'
import { CUSTOMER_IDS, CUSTOMERS, type CustomerId } from '../src/data/customers'
import { draftChange } from '../src/features/settings/changeRequest'
import { candidate } from '../src/data/people'
import { DEMO_STEPS } from '../src/demo/seeds'
import { computeAlerts } from '../src/features/alerts/alerts'
import { companyTasks, EMPLOYEE_TASKS, readiness } from '../src/features/employee/tasks'
import { assessFeasibility } from '../src/features/quote/feasibility'
import { estimateCost } from '../src/features/quote/estimateCost'
import { validateField } from '../src/features/hire-flow/validate'
import { confirmedHire } from '../src/features/sync/events'
import { balance, legalFloor, validateRequest } from '../src/features/timeoff/requests'
import { hasReached, type HireStatus } from '../src/features/tracker/status'

let failed = 0
let passed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) passed++
  else failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `\n      ${detail}`}`)
}

const run = (state: DemoState, actions: Action[]) => actions.reduce(reducer, state)
const step = (n: number) => DEMO_STEPS.find((s) => s.n === n)!.build()
const ms = (iso: string) => new Date(iso).getTime()

/** A hire advanced (with the deposit paid) until it reaches `status`. */
function advanceTo(state: DemoState, status: HireStatus): DemoState {
  for (let i = 0; i < 15 && state.hire && state.hire.status !== status; i++) {
    state = reducer(state, state.hire.status === 'approved_by_customer' && !state.hire.depositPaid ? { type: 'payDeposit' } : { type: 'advance' })
  }
  return state
}

// ── 1. Every demo seed builds, and lands where the story needs it ──
const expected: Record<number, HireStatus | null> = {
  1: null, 2: null, 3: null, 4: null, 5: 'draft', 6: 'draft', 7: 'in_review', 8: 'sent_to_employee',
  9: 'active', 10: 'active', 11: 'active', 12: 'contract_ready', 13: null,
}
for (const s of DEMO_STEPS) {
  let state: DemoState | null = null
  let error = ''
  try {
    state = s.build()
  } catch (e) {
    error = String(e)
  }
  const status = state?.hire?.status ?? null
  check(`seed ${s.n} (${s.path}) builds at ${expected[s.n] ?? 'no hire'}`, !!state && status === expected[s.n], error || `got ${status}`)
}
check('seed 11 has one pending leave request in HRConnect', step(11).timeOffRequests.filter((r) => r.status === 'pending' && r.channel === 'hrconnect').length === 1)
check('seed 12: HRConnect still shows the last confirmed status (in review)', confirmedHire(step(12).hire, step(12).sync)?.status === 'in_review')

// ── 2. Default MVP: no market benchmarking ──
const mvp = effectiveFlags(initialState)
check('defaults: time_off_sync on, market_insights off, release M3', mvp.time_off_sync && !mvp.market_insights && initialState.release === 'M3')
check('defaults: future concepts off', !mvp.contractor_conversion && !mvp.ask_alfie)
const low = { now: initialState.now, salary: 50_000, title: candidate.title, firstName: candidate.firstName }
check('MVP feasibility: no pay-benchmark condition', !assessFeasibility('PT', low).conditions.some((c) => /median|mediana|माध्य/i.test(c.issue + c.fix)))
const lowHire = run(step(6), [{ type: 'saveDraft', hire: { ...step(6).hire!, salary: 50_000 } }, { type: 'activate', payDepositNow: false }])
const lowAdvanced = advanceTo(lowHire, 'in_review')
check('MVP alerts: no salary or benefit-adoption alerts', !computeAlerts(lowAdvanced).some((a) => a.kind === 'insight'))
const withInsights = run(lowAdvanced, [{ type: 'setRelease', release: 'M4' }, { type: 'setFlag', key: 'market_insights', value: true }])
check('M4 + market_insights on: salary alert comes back (concept preserved)', computeAlerts(withInsights).some((a) => a.id === 'salary'))
check('market_insights flag alone, without M4, does nothing', !computeAlerts(run(lowAdvanced, [{ type: 'setFlag', key: 'market_insights', value: true }])).some((a) => a.kind === 'insight'))
check('M4 + market_insights: feasibility flags low pay', assessFeasibility('PT', { ...low, marketInsights: true }).conditions.length > assessFeasibility('PT', low).conditions.length)

// ── 3. Essential alerts stay visible in the MVP ──
const atDeposit = advanceTo(step(7), 'approved_by_customer')
check('deposit unpaid: blocks the hire', atDeposit.hire?.status === 'approved_by_customer' && !atDeposit.hire.depositPaid)
check('deposit unpaid: essential alert shows', computeAlerts(atDeposit).some((a) => a.id === 'deposit' && a.kind === 'essential'))
check('contract ready: approval reminder shows', computeAlerts(advanceTo(step(7), 'contract_ready')).some((a) => a.id === 'contract'))
check('time off rollout paused: alert shows once signed', computeAlerts(run(step(9), [{ type: 'setFlag', key: 'time_off_sync', value: false }])).some((a) => a.id === 'timeoff'))

// ── 4. Activation can't be bypassed ──
const notActivated = step(5)
check('seed 5 is not activated', !notActivated.activated)
check('approve before activation: rejected', reducer(notActivated, { type: 'approve', personId: 'dana-lee' }) === notActivated)
check('Advance before activation: rejected', reducer(notActivated, { type: 'advance' }) === notActivated)
const activated = reducer(notActivated, { type: 'activate', payDepositNow: false })
check('approval out of order (Priya before Dana): rejected', reducer(activated, { type: 'approve', personId: 'priya-shah' }) === activated)

// ── 5. Repeated approvals, retries and decisions don't duplicate ──
const danaOnce = reducer(activated, { type: 'approve', personId: 'dana-lee' })
const danaTwice = reducer(danaOnce, { type: 'approve', personId: 'dana-lee' })
check('Dana approving twice: recorded once', danaTwice.hire?.approvedBy.length === 1 && danaTwice === danaOnce)

// ── 6. Company onboarding: separate track, never blocks employment ──
const signed = advanceTo(step(8), 'signed')
check('template pinned with version', signed.hire?.companyTemplate.id === 'engineering' && signed.hire.companyTemplate.version === 2)
const orientation = reducer(signed, { type: 'completeCompanyTask', id: 'eng_orientation' })
const hr = confirmedHire(orientation.hire, orientation.sync)!
check('employee company task updates the HR tracker', hr.companyTasksDone.includes('eng_orientation'))
check('company task leaves status and employment tasks unchanged', hr.status === 'signed' && hr.tasksDone.length === signed.hire!.tasksDone.length)
check('company task twice: recorded once', reducer(orientation, { type: 'completeCompanyTask', id: 'eng_orientation' }) === orientation)
check('company task can\'t replace a statutory one', reducer(signed, { type: 'completeCompanyTask', id: 'bank' }) === signed)
const managerTask = reducer(orientation, { type: 'completeCompanyTask', id: 'manager_intro' })
check('manager task marked done in HRConnect: no sync event (native)', managerTask.sync.events.length === orientation.sync.events.length)
const activeNoCompany = advanceTo(signed, 'active')
const r = readiness({ ...activeNoCompany.hire!, signed: true })
check('company tasks unfinished: hire still goes active', activeNoCompany.hire?.status === 'active' && r.operational.done === 0)
check('employment readiness true without company tasks', r.employment.ready && !r.operational.ready)
const standard = reducer(signed, { type: 'setOnboardingTemplate', template: 'standard' })
check('Standard template: re-pins a hire with no company task done', standard.hire?.companyTemplate.id === 'standard')
check('template change after a company task: hire keeps her version', reducer(orientation, { type: 'setOnboardingTemplate', template: 'retail' }).hire?.companyTemplate.id === 'engineering')

// ── 7. Sync failure keeps the last confirmed status and tasks ──
const armed = reducer(signed, { type: 'simulateSyncFailure', on: true })
const failedTask = reducer(armed, { type: 'completeEmployeeTask', id: 'personal' })
const seen = confirmedHire(failedTask.hire, failedTask.sync)!
check('failed task event: HRConnect keeps the task as not done', !seen.tasksDone.includes('personal') && failedTask.hire!.tasksDone.includes('personal'))
const queued = reducer(failedTask, { type: 'completeCompanyTask', id: 'eng_orientation' })
check('later company task queues behind the failure: not shown yet', !confirmedHire(queued.hire, queued.sync)!.companyTasksDone.includes('eng_orientation'))
const failedId = queued.sync.events.find((e) => e.status === 'failed')!.id
const retried = reducer(queued, { type: 'retrySync', id: failedId })
const after = confirmedHire(retried.hire, retried.sync)!
check('retry delivers both, in order', after.tasksDone.includes('personal') && after.companyTasksDone.includes('eng_orientation'))
const retriedTwice = reducer(retried, { type: 'retrySync', id: failedId })
check('retry twice: no duplicate events', retriedTwice.sync.events.length === retried.sync.events.length && retriedTwice.sync.events.every((e, i) => e.attempts === retried.sync.events[i].attempts))

// ── 8. Time off: overlaps, manager approval, Pebl confirmation ──
const active = step(9)
const req1 = reducer(active, { type: 'requestTimeOff', from: '2027-04-19', to: '2027-04-23' })
check('leave request accepted', req1.timeOffRequests.length === 1)
const overlap = reducer(req1, { type: 'requestTimeOff', from: '2027-04-21', to: '2027-04-28' })
check('overlapping pending leave: rejected', overlap.timeOffRequests.length === 1)
check('overlap explained in plain language', !!validateRequest(req1.hire!, req1.timeOffRequests, '2027-04-21', '2027-04-28'))
const approved = reducer(req1, { type: 'decideTimeOff', id: 'to-1', approve: true })
check('manager approval: approved, not yet confirmed by Pebl', approved.timeOffRequests[0].status === 'approved' && !approved.timeOffRequests[0].payrollConfirmedAt)
check('overlapping approved leave: rejected', reducer(approved, { type: 'requestTimeOff', from: '2027-04-23', to: '2027-04-23' }).timeOffRequests.length === 1)
check('approving twice: no change', reducer(approved, { type: 'decideTimeOff', id: 'to-1', approve: true }) === approved)
const confirmed = reducer(approved, { type: 'advance' })
check('Advance: Pebl confirms in payroll', !!confirmed.timeOffRequests[0].payrollConfirmedAt && confirmed.sync.events.some((e) => e.name === 'time_off.payroll_confirmed'))
check('confirming twice: no change', reducer(confirmed, { type: 'confirmTimeOff', id: 'to-1' }) === confirmed)
const b = balance(confirmed.hire!, confirmed.timeOffRequests)
check('leave deducted once', b.approved === 5 && b.available === b.total - 5, JSON.stringify(b))
const declinedThenNew = run(req1, [{ type: 'decideTimeOff', id: 'to-1', approve: false }, { type: 'requestTimeOff', from: '2027-04-19', to: '2027-04-23' }])
check('declined leave frees the dates', declinedThenNew.timeOffRequests.length === 2)

// ── 9. The demo clock never runs backwards ──
const onboarding = advanceTo(step(8), 'onboarding')
const late = { ...onboarding, now: '2027-03-12T15:00:00.000Z' }
const lateActive = reducer(late, { type: 'advance' })
check('late onboarding: goes active without reversing the clock', lateActive.hire?.status === 'active' && ms(lateActive.now) >= ms(late.now), `${late.now} -> ${lateActive.now}`)
let s: DemoState = step(7)
let monotonic = true
for (let i = 0; i < 12; i++) {
  const next = reducer(s, s.hire?.status === 'approved_by_customer' && !s.hire.depositPaid ? { type: 'payDeposit' } : { type: 'advance' })
  if (ms(next.now) < ms(s.now)) monotonic = false
  s = next
}
check('full run: clock only moves forward', monotonic && hasReached(s.hire, 'active'))

// ── 10. Shared estimate is a snapshot ──
const shared = step(4).sharedEstimate
const e = estimateCost('PT', candidate.salary)
check('share stores a quote snapshot, not just a recipient', !!shared && shared.sharedWith === 'dana-lee' && shared.monthlyTotal === e.monthlyTotal && shared.salary === candidate.salary)

// ── 11. Reset restores the complete MVP defaults ──
const messy = run(step(10), [
  { type: 'setRelease', release: 'M6' },
  { type: 'setFlag', key: 'time_off_sync', value: false },
  { type: 'setFlag', key: 'market_insights', value: true },
  { type: 'setOnboardingTemplate', template: 'finance' },
])
const reset = reducer(messy, { type: 'reset' })
check(
  'reset: release, flags, template and hire back to defaults',
  reset.release === 'M3' && JSON.stringify(reset.flags) === JSON.stringify(customer.flags) && reset.onboardingTemplate === 'engineering' && !reset.hire && !reset.sharedEstimate && reset.now === initialState.now,
)

// ── 12. Customer profiles: same employment core, different workflow ──
const PEOPLE_IN_CHAIN: Record<CustomerId, string[]> = {
  northwind: ['dana-lee', 'priya-shah'],
  harbor: ['priya-shah'],
  tessel: ['dana-lee', 'grace-okafor', 'priya-shah'],
}
const LEAVE: Record<CustomerId, number> = { northwind: 25, harbor: 22, tessel: 24 }
const FIRST_TASK: Record<CustomerId, string> = { northwind: 'eng_orientation', harbor: 'store_safety', tessel: 'finance_controls' }
const sharedLayer: string[] = []

for (const id of CUSTOMER_IDS) {
  const fresh = reducer(step(10), { type: 'reset', customer: id })
  check(`${id}: switching resets to Monday with no hire`, fresh.customerId === id && !fresh.hire && fresh.now === initialState.now && fresh.release === 'M3')

  // The full lifecycle, as this customer: draft → its own chain → contract → signed → active → time off.
  const draft = step(6)
  check(`${id}: Maria is the same hire`, draft.hire?.firstName === 'Maria' && draft.hire.city === 'Lisbon' && draft.hire.salary === 60_000)
  check(`${id}: its own approval chain`, JSON.stringify(draft.hire?.approvers.map((a) => a.personId)) === JSON.stringify(PEOPLE_IN_CHAIN[id]))
  // Only the next approver can approve: the last person in the chain can't jump the queue.
  const last = PEOPLE_IN_CHAIN[id][PEOPLE_IN_CHAIN[id].length - 1]
  if (PEOPLE_IN_CHAIN[id].length > 1) check(`${id}: approvals go in order`, reducer(draft, { type: 'approve', personId: last }) === draft)
  let life = draft
  for (const person of PEOPLE_IN_CHAIN[id]) life = reducer(life, { type: 'approve', personId: person })
  check(`${id}: whole chain approved → submitted to Pebl`, life.hire?.status === 'submitted')
  life = advanceTo(life, 'sent_to_employee')
  life = reducer(life, { type: 'signContract' })
  check(`${id}: Maria signs`, life.hire?.status === 'signed')
  life = reducer(life, { type: 'completeCompanyTask', id: FIRST_TASK[id] })
  check(`${id}: its own company checklist`, life.hire!.companyTasksDone.includes(FIRST_TASK[id]) && life.hire!.companyTemplate.id === CUSTOMERS[id].onboardingTemplate)
  life = advanceTo(life, 'active')
  check(`${id}: goes active`, life.hire?.status === 'active')
  check(`${id}: leave entitlement ${LEAVE[id]} days`, balance(life.hire!, []).total === LEAVE[id])
  life = run(life, [{ type: 'requestTimeOff', from: '2027-04-19', to: '2027-04-23' }])
  life = reducer(life, { type: 'decideTimeOff', id: life.timeOffRequests[0].id, approve: true })
  life = reducer(life, { type: 'advance' })
  check(`${id}: time off approved by the manager, confirmed by Pebl`, life.timeOffRequests[0].status === 'approved' && !!life.timeOffRequests[0].payrollConfirmedAt)

  // What must never change between customers.
  const probation = validateField(countryConfig.PT.fields.find((f) => f.id === 'probationDays')!, 240)
  check(`${id}: 240-day probation still blocked`, !!probation)
  sharedLayer.push(JSON.stringify({ contract: countryConfig.PT.contractTemplateId, fields: countryConfig.PT.fields.map((f) => [f.id, f.kind === 'number' ? [f.min?.value, f.max?.value] : f.options.length]), statutory: EMPLOYEE_TASKS.map((x) => x.id), floor: legalFloor(life.hire!) }))
}
check('shared layer identical for every customer', new Set(sharedLayer).size === 1)

// ── 13. Simulated change requests ──
const tessel = reducer(step(8), { type: 'reset', customer: 'tessel' })
const tesselHire = step(8)
const tesselChange = CUSTOMERS.tessel.change
const approvedChange = reducer(tesselHire, { type: 'approveChange', id: tesselChange.id })
check('change approved: configuration v1.1', configVersion(approvedChange) === 'v1.1' && configVersion(tessel) === 'v1.0')
check('change approved: AML refresher joins her checklist (no company task done yet)', companyTasks(approvedChange.hire!.companyTemplate).some((x) => x.id === 'aml_refresher'))
check('change approved twice: no change', reducer(approvedChange, { type: 'approveChange', id: tesselChange.id }) === approvedChange)
check('another customer\'s change id: ignored', reducer(tesselHire, { type: 'approveChange', id: CUSTOMERS.northwind.change.id }) === tesselHire)
const back = reducer(approvedChange, { type: 'reset', customer: 'northwind' })
check('other customers unaffected', back.appliedChanges.length === 0 && configVersion(back) === 'v1.0')
const refused = draftChange('Set Portugal annual leave to 18 days', CUSTOMERS.tessel, false)
check('legal change refused with the reason', refused.kind === 'refused' && refused.reason.includes('22'))
check('probation over the legal maximum refused', draftChange('Make probation 240 days', CUSTOMERS.harbor, false).kind === 'refused')
check('preset request drafts a proposal', draftChange(CUSTOMERS.harbor.change.prompt, CUSTOMERS.harbor, false).kind === 'proposal')
// Harbor: forklift module targets the warehouse only. Northwind: security sign-off only over $100k.
reducer(step(1), { type: 'reset', customer: 'harbor' })
const harborDone = reducer(step(8), { type: 'approveChange', id: CUSTOMERS.harbor.change.id })
check('Harbor: forklift module not added for an engineer', !companyTasks(harborDone.hire!.companyTemplate).some((x) => x.id === 'forklift'))
reducer(step(1), { type: 'reset', customer: 'northwind' })
const nwApplied = reducer(step(4), { type: 'approveChange', id: CUSTOMERS.northwind.change.id })
const senior = reducer(nwApplied, { type: 'saveDraft', hire: { ...step(6).hire!, salary: 120_000 } })
check('Northwind: security sign-off first for an engineer over $100k', senior.hire?.approvers[0].personId === 'sam-rivera')
const maria = reducer(nwApplied, { type: 'saveDraft', hire: step(6).hire! })
check('Northwind: Maria at $64,800 skips the security sign-off', !maria.hire?.approvers.some((a) => a.personId === 'sam-rivera'))

// 14. Team time off: entity requests are decided natively in HRConnect, only by the approver.
reducer(step(1), { type: 'reset', customer: 'northwind' })
const fresh = reducer(step(1), { type: 'reset' })
check('seed: two pending team requests, one waiting on Priya', fresh.teamRequests.filter((r) => r.status === 'pending').length === 2 && fresh.teamRequests.filter((r) => r.approverId === 'priya-shah').length === 1)
check('bell shows the request Priya decides', computeAlerts(fresh).some((a) => a.id === 'leave-tr-lauren'))
const laurenOk = reducer(fresh, { type: 'decideTeamTimeOff', id: 'tr-lauren', approve: true })
check('Priya approves her report\'s request', laurenOk.teamRequests.find((r) => r.id === 'tr-lauren')?.status === 'approved' && !computeAlerts(laurenOk).some((a) => a.id === 'leave-tr-lauren'))
check('decided once only', reducer(laurenOk, { type: 'decideTeamTimeOff', id: 'tr-lauren', approve: false }) === laurenOk)
check('another manager\'s request: Priya cannot decide it', reducer(fresh, { type: 'decideTeamTimeOff', id: 'tr-owen', approve: true }) === fresh)
check('reset restores the pending request', reducer(laurenOk, { type: 'reset' }).teamRequests.find((r) => r.id === 'tr-lauren')?.status === 'pending')
check('seed is not shared between resets', fresh.teamRequests.find((r) => r.id === 'tr-lauren')?.status === 'pending')
const mariaLeave = step(11)
check('Maria\'s pending request shows in the bell while the rollout is on', computeAlerts(mariaLeave).some((a) => a.id.startsWith('leave-to-')))

console.log(`\n${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
