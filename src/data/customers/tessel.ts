import type { CustomerProfile } from './index'
import { approver, MVP_FLAGS, rule, SHARED_MAPPINGS } from './helpers'

/** Financial services, 650 people. Every international hire goes through Compliance. */
export const tessel: CustomerProfile = {
  id: 'tessel',
  name: 'Tessel Bank',
  legalName: 'Tessel Bank, N.A.',
  industry: 'industry.finance',
  headcount: 650,
  emailDomain: 'tesselbank.example',
  address: '75 State Street, Boston, MA 02109, United States',
  taxId: 'EIN 47-3308821',
  entities: ['US', 'GB'],
  entityWorkforce: [
    { code: 'US', entity: 'Tessel Bank, N.A.', people: 520, annualCostUsd: 78_000_000 },
    { code: 'GB', entity: 'Tessel Bank UK Ltd', people: 130, annualCostUsd: 15_600_000 },
  ],
  annualPeopleCostUsd: 93_600_000,
  departments: ['Engineering', 'Risk & Compliance', 'Operations', 'Lending', 'Finance', 'People', 'Executive'],
  flags: { ...MVP_FLAGS },
  approvalRules: [
    rule({
      id: 'intl-all',
      text: 'rule.tesselAll',
      basis: 'annual_cost',
      thresholdUsd: 0,
      approvers: [approver('dana-lee', 'role.finance'), approver('grace-okafor', 'role.compliance'), approver('priya-shah', 'role.headOfPeople')],
    }),
  ],
  onboardingTemplate: 'finance',
  policyDefaults: { annualLeaveDays: 24, probationDays: 90 },
  learning: 'learning.tessel',
  docs: {
    requirements: [
      { id: 'TB-REQ-01', text: 'Every international hire is approved by Finance, then Compliance, then HR.' },
      { id: 'TB-REQ-02', text: 'New hires get 24 days of annual leave, or the legal minimum if that is higher.' },
      { id: 'TB-REQ-03', text: 'AML and compliance training is done in the first week.' },
      { id: 'TB-REQ-04', text: 'The new hire acknowledges the background check before systems access.' },
      { id: 'TB-REQ-05', text: 'Systems access needs approval from two people (manager and IT).' },
    ],
    mappings: [
      ...SHARED_MAPPINGS,
      { hrconnect: 'Background check status', pebl: 'Not shared (stays in HRConnect)', owner: 'Customer' },
      { hrconnect: 'Compliance approver', pebl: 'approval.chain[1]', owner: 'Customer' },
    ],
    decisions: [
      { date: '2027-01-13', what: 'Compliance approves every international hire, whatever the salary.', why: 'Regulator expects a compliance record for each hire.', approvedBy: 'Grace Okafor, Head of Compliance' },
      { date: '2027-01-20', what: 'Background check results stay in HRConnect; Pebl sees only that it is acknowledged.', why: 'Data minimisation: Pebl does not need the result to employ.', approvedBy: 'Grace Okafor, Head of Compliance' },
      { date: '2027-01-27', what: 'Systems access uses dual approval.', why: 'Bank access-control policy.', approvedBy: 'Priya Shah, Head of People' },
    ],
    tests: [
      { id: 'TB-AT-01', text: 'A Portugal hire at €60,000 routes to Finance, Compliance, then HR.', pass: true },
      { id: 'TB-AT-02', text: 'Only the next approver in the chain can approve.', pass: true },
      { id: 'TB-AT-03', text: 'Leave entitlement shows 24 days (policy) above the 22-day legal floor.', pass: true },
      { id: 'TB-AT-04', text: 'The checklist shows AML training, background check acknowledgement, dual-approval access and manager introduction.', pass: true },
      { id: 'TB-AT-05', text: 'Background check results are never sent to Pebl.', pass: true },
    ],
    history: [
      { version: 'v0.9', date: '2027-01-20', changes: ['Pilot setup: three-step approval chain, regulated onboarding template, leave policy.'], approvedBy: 'Grace Okafor, Head of Compliance', tests: ['TB-AT-01', 'TB-AT-02', 'TB-AT-03'] },
      { version: 'v1.0', date: '2027-02-03', changes: ['Go-live: dual-approval systems access, background check kept in HRConnect.'], approvedBy: 'Priya Shah, Head of People', tests: ['TB-AT-01 to TB-AT-05'] },
    ],
  },
  change: {
    id: 'TB-CR-01',
    prompt: 'Add an AML refresher in week 2.',
    match: ['aml', 'refresher'],
    reuse: 'Reusable feature found: onboarding tasks with a due day already exist. No new code.',
    before: ['AML and compliance training', 'Background check acknowledgement', 'Systems access with dual approval', 'Manager introduction'],
    after: ['AML and compliance training', 'Background check acknowledgement', 'Systems access with dual approval', 'Manager introduction', '+ AML refresher · Day 8 (week 2) · Employee'],
    impact: {
      screens: ['Employee checklist', 'Tracker readiness'],
      integrations: ['Compliance LMS: course link (future concept)'],
      otherCustomers: 'None',
    },
    tests: [
      'TB-AT-06: New hires get the AML refresher, due day 8.',
      'TB-AT-07: A hire who has started company tasks keeps her pinned version.',
      'TB-AT-08: The refresher never changes employment or payroll status.',
    ],
    docs: ['Requirements: add TB-REQ-06', 'Configuration summary', 'Decision log', 'Change history: v1.1'],
    effect: { kind: 'task', task: { id: 'aml_refresher', owner: 'employee', dueDay: 8 } },
    adds: {
      requirement: { id: 'TB-REQ-06', text: 'New hires complete an AML refresher in week 2 (day 8).' },
      decision: { what: 'Add an AML refresher in week 2.', why: 'Audit finding: first-week training alone was not retained.', approvedBy: 'Grace Okafor, Head of Compliance' },
    },
    summary: 'AML refresher in week 2.',
  },
}
