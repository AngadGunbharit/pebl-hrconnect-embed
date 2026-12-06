import type { CustomerProfile } from './index'
import { approver, MVP_FLAGS, rule, SHARED_MAPPINGS } from './helpers'

/** Software, 400 people. The main demo story. */
export const northwind: CustomerProfile = {
  id: 'northwind',
  name: 'Northwind Labs',
  legalName: 'Northwind Labs, Inc.',
  industry: 'industry.software',
  headcount: 400,
  emailDomain: 'northwindlabs.com',
  address: '548 Market Street, Suite 300, San Francisco, CA 94104, United States',
  taxId: 'EIN 84-2931047',
  entities: ['US', 'GB'],
  entityWorkforce: [
    { code: 'US', entity: 'Northwind Labs, Inc.', people: 318, annualCostUsd: 49_100_000 },
    { code: 'GB', entity: 'Northwind Labs Ltd', people: 82, annualCostUsd: 9_300_000 },
  ],
  annualPeopleCostUsd: 58_400_000,
  departments: ['Engineering', 'Product', 'Design', 'Sales', 'Customer Success', 'Finance', 'People', 'Executive'],
  flags: { ...MVP_FLAGS },
  approvalRules: [
    rule({
      id: 'intl-over-50k',
      text: 'rule.intlOver50k',
      basis: 'annual_cost',
      thresholdUsd: 50_000,
      approvers: [approver('dana-lee', 'role.finance'), approver('priya-shah', 'role.headOfPeople')],
    }),
  ],
  onboardingTemplate: 'engineering',
  policyDefaults: { annualLeaveDays: 25, probationDays: 90 },
  learning: 'learning.northwind',
  docs: {
    requirements: [
      { id: 'NW-REQ-01', text: 'International hires over $50,000 a year are approved by Finance, then the Head of People.' },
      { id: 'NW-REQ-02', text: 'New hires get 25 days of annual leave, or the legal minimum if that is higher.' },
      { id: 'NW-REQ-03', text: 'Engineering hires need security training before system access.' },
      { id: 'NW-REQ-04', text: 'Managers book an introduction call before day one.' },
      { id: 'NW-REQ-05', text: 'International hires appear in the directory and headcount like every other employee.' },
    ],
    mappings: [...SHARED_MAPPINGS, { hrconnect: 'Engineering level', pebl: 'role.seniority', owner: 'Customer' }],
    decisions: [
      { date: '2027-01-11', what: 'Use the existing $50,000 approval rule for international hires.', why: 'Priya already runs it for domestic hires; no new process to learn.', approvedBy: 'Priya Shah, Head of People' },
      { date: '2027-01-18', what: 'Security training comes before systems access.', why: 'Northwind security policy; IT grants access only after the course.', approvedBy: 'Sam Rivera, Head of Engineering' },
      { date: '2027-01-25', what: 'Time off sync on from day one of the pilot.', why: 'Managers approve leave in HRConnect today; email approval would be a step back.', approvedBy: 'Priya Shah, Head of People' },
    ],
    tests: [
      { id: 'NW-AT-01', text: 'A Portugal hire at €60,000 routes to Finance, then Head of People.', pass: true },
      { id: 'NW-AT-02', text: 'Leave entitlement shows 25 days (policy) above the 22-day legal floor.', pass: true },
      { id: 'NW-AT-03', text: 'Systems access stays open until security training is done.', pass: true },
      { id: 'NW-AT-04', text: 'Probation of 240 days in Portugal is blocked with the legal reason.', pass: true },
      { id: 'NW-AT-05', text: 'The new hire appears in the directory tagged EOR · Pebl.', pass: true },
      { id: 'NW-AT-06', text: 'Time-off requests are approved by the manager in HRConnect.', pass: true },
    ],
    history: [
      { version: 'v0.9', date: '2027-01-18', changes: ['Pilot setup: approval rule, engineering onboarding template, leave policy.'], approvedBy: 'Priya Shah, Head of People', tests: ['NW-AT-01', 'NW-AT-02', 'NW-AT-03'] },
      { version: 'v1.0', date: '2027-02-01', changes: ['Go-live: time off sync on, directory tagging checked.'], approvedBy: 'Priya Shah, Head of People', tests: ['NW-AT-01 to NW-AT-06'] },
    ],
  },
  change: {
    id: 'NW-CR-01',
    prompt: 'Add a security sign-off for engineering hires over $100k.',
    match: ['security', 'engineering'],
    reuse: 'Reusable feature found: the conditional approval step already exists in the approval engine. No new code.',
    before: ['International hires over $50,000: Finance → Head of People'],
    after: ['International hires over $50,000: Finance → Head of People', '+ Engineering hires over $100,000 (base salary): Security sign-off by Sam Rivera first'],
    impact: {
      screens: ['Approval routing', 'Settings → Configuration'],
      integrations: ['None. Approvals stay inside HRConnect.'],
      otherCustomers: 'None',
    },
    tests: [
      'NW-AT-07: Engineering hire at $120,000 routes to Security, Finance, then Head of People.',
      'NW-AT-08: Engineering hire at $64,800 (Maria) skips the security sign-off.',
      'NW-AT-09: Sales hire at $120,000 skips the security sign-off.',
    ],
    docs: ['Requirements: add NW-REQ-06', 'Configuration summary', 'Decision log', 'Change history: v1.1'],
    effect: {
      kind: 'approval_step',
      step: { department: 'Engineering', basis: 'base_salary', minUsd: 100_000, personId: 'sam-rivera', roleKey: 'role.security', position: 'first' },
    },
    adds: {
      requirement: { id: 'NW-REQ-06', text: 'Engineering hires over $100,000 need a security sign-off before Finance approves.' },
      decision: { what: 'Add a security sign-off for engineering hires over $100,000.', why: 'Senior engineers get production access in week one.', approvedBy: 'Priya Shah, Head of People' },
    },
    summary: 'Security sign-off for engineering hires over $100,000.',
  },
}
