import type { CustomerProfile } from './index'
import { approver, MVP_FLAGS, rule, SHARED_MAPPINGS } from './helpers'

/** Retail, 1,200 people. HR approves alone below $70,000 base salary. */
export const harbor: CustomerProfile = {
  id: 'harbor',
  name: 'Harbor & Pine Outfitters',
  legalName: 'Harbor & Pine Outfitters, Inc.',
  industry: 'industry.retail',
  headcount: 1_200,
  emailDomain: 'harborpine.example',
  address: '210 Waterfront Avenue, Portland, OR 97209, United States',
  taxId: 'EIN 93-5512408',
  entities: ['US', 'GB'],
  entityWorkforce: [
    { code: 'US', entity: 'Harbor & Pine Outfitters, Inc.', people: 1_040, annualCostUsd: 62_400_000 },
    { code: 'GB', entity: 'Harbor & Pine Outfitters Ltd', people: 160, annualCostUsd: 8_600_000 },
  ],
  annualPeopleCostUsd: 71_000_000,
  departments: ['Stores', 'Warehouse', 'Merchandising', 'Engineering', 'Finance', 'People', 'Executive'],
  flags: { ...MVP_FLAGS },
  approvalRules: [
    rule({
      id: 'intl-under-70k',
      text: 'rule.harborUnder70k',
      basis: 'base_salary',
      thresholdUsd: 0,
      maxUsd: 70_000,
      approvers: [approver('priya-shah', 'role.headOfPeople')],
    }),
    rule({
      id: 'intl-over-70k',
      text: 'rule.harborOver70k',
      basis: 'base_salary',
      thresholdUsd: 70_000,
      approvers: [approver('dana-lee', 'role.finance'), approver('priya-shah', 'role.headOfPeople')],
    }),
  ],
  onboardingTemplate: 'retail',
  policyDefaults: { annualLeaveDays: 22, probationDays: 90 },
  learning: 'learning.harbor',
  docs: {
    requirements: [
      { id: 'HP-REQ-01', text: 'International hires under $70,000 base salary are approved by HR alone; above that, Finance approves first.' },
      { id: 'HP-REQ-02', text: 'New hires get the legal minimum of annual leave in each country (22 days in Portugal).' },
      { id: 'HP-REQ-03', text: 'Store safety training is done in the first week, before a first solo shift.' },
      { id: 'HP-REQ-04', text: 'Store managers set up shift schedules before day one.' },
      { id: 'HP-REQ-05', text: 'Point-of-sale training is assigned to every store and support hire.' },
    ],
    mappings: [...SHARED_MAPPINGS, { hrconnect: 'Store location', pebl: 'employment.work_location', owner: 'Customer' }],
    decisions: [
      { date: '2027-01-12', what: 'HR approves international hires under $70,000 base salary alone.', why: 'Most store roles sit below it; Finance reviews the rest.', approvedBy: 'Priya Shah, Head of People' },
      { date: '2027-01-19', what: 'Leave policy follows each country\'s legal minimum.', why: 'Matches the domestic policy for store staff.', approvedBy: 'Dana Lee, Finance' },
      { date: '2027-01-26', what: 'Shift scheduling is owned by the store manager.', why: 'Managers build rotas in HRConnect today.', approvedBy: 'Priya Shah, Head of People' },
    ],
    tests: [
      { id: 'HP-AT-01', text: 'A Portugal hire at €60,000 ($64,800) routes to HR only.', pass: true },
      { id: 'HP-AT-02', text: 'A hire at $80,000 base routes to Finance, then HR.', pass: true },
      { id: 'HP-AT-03', text: 'Leave entitlement shows 22 days, the legal floor.', pass: true },
      { id: 'HP-AT-04', text: 'The checklist shows store safety, point of sale, shift scheduling and the manager walk-through.', pass: true },
      { id: 'HP-AT-05', text: 'An unfinished store task never blocks the start date.', pass: true },
    ],
    history: [
      { version: 'v0.9', date: '2027-01-19', changes: ['Pilot setup: two approval rules, store onboarding template, legal-minimum leave.'], approvedBy: 'Priya Shah, Head of People', tests: ['HP-AT-01', 'HP-AT-02', 'HP-AT-03'] },
      { version: 'v1.0', date: '2027-02-02', changes: ['Go-live: shift scheduling owned by store managers.'], approvedBy: 'Priya Shah, Head of People', tests: ['HP-AT-01 to HP-AT-05'] },
    ],
  },
  change: {
    id: 'HP-CR-01',
    prompt: 'Add a forklift safety module for warehouse roles.',
    match: ['forklift'],
    reuse: 'Reusable feature found: onboarding tasks can already target one department. No new code.',
    before: ['Store safety training', 'Point-of-sale training', 'Shift scheduling setup', 'Manager walk-through'],
    after: ['Store safety training', 'Point-of-sale training', 'Shift scheduling setup', 'Manager walk-through', '+ Forklift safety module · Warehouse roles only · Day 3 · Employee'],
    impact: {
      screens: ['Employee checklist (warehouse hires only)', 'Tracker readiness'],
      integrations: ['Retail training LMS: course link (future concept)'],
      otherCustomers: 'None',
    },
    tests: [
      'HP-AT-06: A warehouse hire gets the forklift module, due day 3.',
      'HP-AT-07: An engineering hire (Maria) does not get it.',
      'HP-AT-08: The forklift module never blocks the start date.',
    ],
    docs: ['Requirements: add HP-REQ-06', 'Configuration summary', 'Decision log', 'Change history: v1.1'],
    effect: { kind: 'task', task: { id: 'forklift', owner: 'employee', dueDay: 3, department: 'Warehouse' } },
    adds: {
      requirement: { id: 'HP-REQ-06', text: 'Warehouse hires complete the forklift safety module by day 3.' },
      decision: { what: 'Add a forklift safety module for warehouse roles.', why: 'Insurance requires it before warehouse equipment use.', approvedBy: 'Priya Shah, Head of People' },
    },
    summary: 'Forklift safety module for warehouse roles.',
  },
}
