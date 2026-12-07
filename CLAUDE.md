# CLAUDE.md: Pebl × HRConnect embed prototype

You are building a clickable prototype for a Senior PM case study panel at Pebl (an AI-first Employer of Record, formerly Velocity Global). The panel is product, engineering and design leaders. They will see this for the first time, live, during a 30-minute presentation. It must make sense in seconds and never break.

This is a demo, not a product. No backend, no real auth, no real API calls. Everything runs in the browser from mock data.

## 1. The case in one paragraph

HRConnect is a fictional mid-market HRIS with 4,000+ customers. It wants Pebl's EOR service embedded as a native, co-branded "Hire internationally" experience: an HR admin starts an EOR hire, executes a compliant contract, tracks onboarding and manages time off, all inside HRConnect. Our thesis: one shared employment platform, and each customer configures its own workflow. Customer-specific changes are documented, AI drafts them, and people approve them. Everything is configuration and feature flags. Anything custom is built once as a capability and rolled out per customer, starting with the pilot. Switching customers changes approvals, onboarding and policies; country rules, contracts and legal readiness stay the same.

## 2. Who we are designing for

**Priya Shah**, Head of People at a 400-person software company. Team of 6. She lives in HRConnect and configured it herself. She wants control, fit with her setup, certainty before committing, one workforce, and to look good to her CEO.

> "I don't need another vendor. I need my system to just do this."

**Maria Costa**, senior engineer in Lisbon, Priya's new hire. She wants to feel she joined the company, not an agency.

> "Who do I actually work for?"

## 3. The demo story (the happy path)

Monday, 9:04 am. The CEO messages Priya: "We found a great engineer in Lisbon. Can we get her started March 1?"

1. Priya opens HRConnect. The CEO's ask is a Hiring request on Home ("Waiting on you", received by email). Start hire opens Add employee with Maria's details and Portugal filled in (or People → Add employee → Portugal).
2. HRConnect knows the company has no entity in Portugal. An inline banner appears: "You don't have an entity in Portugal. Hire through Pebl. See cost and timeline instantly."
3. Instant answer (no account, no sales call): total monthly and annual cost, earliest start date and what Portuguese law requires. She shares the estimate with Finance in one click; Finance gets a snapshot of the numbers as quoted. (Recommendations drawn from similar companies are a future concept, M4.)
4. Hire flow (Pebl component, themed as HRConnect): pre-filled from HRConnect. Schema-driven country fields. Guardrails block anything unlawful and explain why in plain language. Essential employment alerts appear inline; pay benchmarks do not in the MVP.
5. First-hire activation: click-through terms (no MSA, no sales call), company details pre-filled from HRConnect, deposit shown clearly. Nothing reaches Pebl before activation, including through the demo's Advance button.
6. Her own approval chain applies automatically: "Routed to Dana Lee (Finance) per your approval rules." Dana approves.
7. Tracker: stages, whose move it is, start-date risk. Demo controls advance time: Pebl review → contract ready → sent to Maria → signed → onboarding → active.
8. Maria's view (phone-width): co-branded welcome, her named Pebl HR specialist, contract signing, and two checklists: Pebl's employment tasks (statutory) and the customer's own onboarding template (Northwind: engineering orientation, security training, engineering systems access, manager introduction).
9. Directory: Maria appears like every other employee, tagged "EOR · Pebl". Headcount and cost include her.
10. Settings → Entitlements: Time off sync is a required MVP capability, rolled out per customer and on by default. Switching it off pauses the rollout (the Time off tab leaves Maria's profile and approvals go by email); switching it on brings it back. That one toggle demonstrates the whole configuration thesis.
11. Closing beat (about 30 seconds): Demo drawer → Customer → Tessel Bank. Settings → Configuration shows a three-step approval chain and AML training, while the locked shared layer (country rules, contracts, legal readiness, payroll) is unchanged. "Same core, different workflow."

Target: steps 1 to 10 run in under 7 minutes with a presenter clicking (about 6:30), and the customer switch adds at most 30 seconds. The presenter script is DEMO_SCRIPT.md.

## 4. Design rules (every screen must pass these)

- Fit her setup, don't replace it. Her approval chains, roles and fields carry over automatically.
- Answer first, commit later. Cost, timeline and legality before any account, contract or sales call.
- One workforce, everywhere. International hires look and feel like every other employee.
- Make her look good. Every screen helps her give a confident yes to her CEO.
- Learn from every customer, and recommend. Suggest what similar companies do (pay, benefits, approvals, next step). Future concept (M4, `market_insights`): off in the MVP.
- Act like a consultant, not a form. Flag problems early, explain plainly, recommend the fix, human specialist one click away.
- Fast to deploy. Partner live in weeks, customer on in minutes, first quote in seconds.

## 5. Screens to build

Build in this priority order. P0 must be done before anything in P1.

| # | Screen | Priority | Notes |
|---|---|---|---|
| 1 | HRConnect app shell | P0 | Left nav: Home, People, Hiring, Time off, Reports, Settings. Top bar with company name "Northwind Labs" and Priya's avatar |
| 2 | People list + Add employee | P0 | Country select triggers the EOR banner for countries without an entity |
| 3 | Instant answer panel | P0 | Cost breakdown, earliest start, legal must-knows, recommendation, "Share estimate" |
| 4 | Hire flow (4 steps) | P0 | Role & start date → Compensation (live cost) → Country terms & eligibility → Review & submit |
| 5 | First-hire activation | P0 | Terms checkbox, pre-filled company details, deposit amount and why |
| 6 | Approval routing | P0 | Shows Priya's existing rule and approver; a demo button approves as Dana |
| 7 | Onboarding tracker | P0 | Table of hires; detail drawer with timeline, "waiting on" owner, start-date risk |
| 8 | Directory with Maria | P0 | Same card style as everyone; "EOR · Pebl" tag; headcount and cost update |
| 9 | Settings → Entitlements & feature flags | P0 | Toggles (see section 7); toggling changes the app live |
| 10 | Maria's employee view | P1 | Phone-width frame; welcome, specialist, sign contract, Pebl employment checklist and the customer's onboarding checklist (ANG-60) |
| 11 | Alerts | P1 | Essential (MVP, always on): "Start date at risk: deposit unpaid", contract approval, time-off rollout paused. Market intelligence (future concept M4, `market_insights`): "Salary is 12% below the market median for this role in Lisbon", benefit adoption |
| 12 | Contractor conversion | P1 | Future concept (M5), behind a flag: "You pay 3 contractors in Brazil. See misclassification risk and the cost to convert" |
| 13 | Ask Alfie (hire by intent) | P2 | Future concept (M6). Text box: "Hire Maria Costa in Lisbon at €60k starting March 1, reports to Sam" → pre-fills the flow. Mocked parsing is fine |
| 14 | Partner console (HRConnect admin) | P2 | Branding, enabled modules, entry points. Shows configuration once per partner |
| 15 | Customer profiles + switcher | P0 | Northwind Labs, Harbor & Pine Outfitters, Tessel Bank in `src/data/customers/`. Same hire (Maria, Lisbon, €60,000). Switch in the Demo drawer or `?customer=northwind\|harbor\|tessel`; switching resets the demo for that customer |
| 16 | Settings → Configuration | P0 | Header (name, industry, version). Panels: 1 shared Pebl capabilities (locked, "Same for every customer"), 2 approvals, 3 onboarding (owner, due day), 4 learning integration (future concept), plus leave policy |
| 17 | Home → candidates in pipeline | P0 | "Candidate selected → ready to start" for each candidate in progress (entity and EOR, one scale): business days per phase from the demo clock, the phase under way marked. No future-state targets |
| 18 | Settings → Implementation context | P1 | Tabs: requirements, configuration, data mappings, decisions, acceptance tests. Change history (versions). Request a change: simulated AI draft (reuse, before/after, impact, tests, docs) → Approve → v1.1. Legal changes refused with the reason |
| 19 | Learning plan card on the profile | P2 | Future concept: "Role-based learning plan, from the customer's LMS" |

## 6. Hire status model

Use one state machine everywhere (tracker, Maria's view, directory):

```
draft → submitted → in_review → (changes_requested → submitted) → contract_ready
→ approved_by_customer → sent_to_employee → signed → onboarding → active
cancelled is reachable from any state before active
```

Each status has: label, plain-language description, owner ("Waiting on you", "Waiting on Pebl", "Waiting on Maria"), and an expected duration.

Blockers are first-class: deposit unpaid blocks approved_by_customer → sent_to_employee. Show it as "Waiting on you: pay deposit", never as Pebl being slow. First-hire activation blocks draft → submitted, and only the next approver in the chain can approve.

Onboarding has two tracks on the same hire (one state model for Maria's and Priya's views):

- Employment (Pebl, statutory): contract plus five tasks (personal details, bank, NIF, ID, benefits). Drives signed → onboarding → active. Priya sees completion only, never bank or ID details.
- Operational (customer template, versioned, pinned to the hire): orientation, security training, manager introduction, systems access, plus a department task for the Engineering, Retail and Finance templates. Each task has an owner (employee, manager, IT). Completing them never changes employment or payroll status, and an unfinished one never blocks the start date. A template can't remove or replace a statutory task.

Time off: the manager approves in HRConnect (or by email while the rollout is paused), then Pebl confirms in payroll as a separate step. Overlapping pending or approved requests are rejected.

HRConnect shows only what Pebl delivered: while a sync event is stuck, the tracker keeps the last confirmed status and task completions. The demo clock never moves backwards.

## 7. Configuration model (three layers)

Partner and country layers live in one typed config file (`src/config/flags.ts`); each customer's layer is its own profile file in `src/data/customers/`. The presenter can show both from the Demo drawer.

| Layer | Who sets it | Examples |
|---|---|---|
| Partner (HRConnect) | Pebl and HRConnect, once | brand colors, enabled modules, entry points, support routing |
| Customer (one profile per tenant in `src/data/customers/`) | The customer's admin, self-serve | eor_hiring, time_off_sync (on by default: a rollout control), market_insights, contractor_conversion, ask_alfie, approval rules, who can hire, onboarding template (tasks with owner and due day), leave policy, learning system, implementation documents |
| Country (Pebl-owned) | Never the customer | required fields, legal limits, self-serve vs assisted, contract template id |

Rule to show in the UI: customers configure preferences above the legal floor, never below it. Flags decide what is offered, never what is legal.

Releases are separate from entitlements. M3 is the complete MVP and the default. M4 (market_insights), M5 (contractor_conversion) and M6 (ask_alfie) are future concepts, labelled "Future concept" wherever they show. A feature works only when its release is shown (presenter setting) and the customer's flag is on (`featureOn` in flags.ts).

## 8. Mock data

Put mock data in `src/data/`. Label every money figure in the UI as "Estimate · illustrative". Do not present these numbers as real Pebl pricing or legal advice.

- Company: Northwind Labs, 400 employees, entities in United States and United Kingdom only. This is the default customer.
- Other customers (fictional; never use real companies, brands or logos):
  - Harbor & Pine Outfitters: retail, 1,200 people. HR alone approves up to $70k base salary; above that, Finance then HR. Store onboarding template. 22 days of leave.
  - Tessel Bank: financial services, 650 people. Every hire goes to Finance, then Compliance (Grace Okafor), then HR. Regulated onboarding template. 24 days of leave.
  - Northwind's leave policy is 25 days.
- Approval rule: international hires over $50k go to Finance (Dana Lee), then Priya.
- People: about 12 employees with realistic names, titles, departments and managers. Sam Rivera is Head of Engineering.
- Candidate: Maria Costa, Senior Software Engineer, Lisbon, Portugal, €60,000 base, reports to Sam Rivera.
- Pebl fee: "from $399 per employee per month" (Pebl's published starting price).
- Countries (self-serve): Portugal, Germany, Brazil, India, Canada. One assisted example: Nigeria ("A Pebl specialist completes this hire. Expect 5 to 7 business days").

Portugal rules for the demo (illustrative; mark as such):

- Salary paid in 14 instalments (12 monthly plus holiday and Christmas allowances).
- Employer social security about 23.75%.
- Paid annual leave minimum: 22 working days.
- Probation: typically 90 days; up to 180 days for senior technical roles.
- Earliest start: about 10 business days from submission.

Build the cost calculator as a pure function `estimateCost(country, salary, options)` returning gross, employer contributions, Pebl fee, monthly total, annual total, with currency and a USD equivalent at a fixed, labeled rate.

## 9. Visual direction

- HRConnect is fictional: a clean, calm SaaS look. One brand color (deep teal) and neutral grays. System font stack.
- The Pebl component inherits HRConnect's theme tokens (color, radius, font), plus a small "Powered by Pebl" text mark. Do not copy Pebl's real logo or brand assets; use plain text.
- Plain language everywhere. No lorem ipsum. Every number has a unit. Every error explains the rule.
- Desktop first at 1440×900 (projector), still usable at 1280×720. Maria's view is a 390px phone frame.
- Accessible: real buttons and labels, visible focus, color never the only signal.

## 10. Presenter controls

A small floating "Demo" button (bottom-right, toggled with the D key) opens a drawer with:

- Reset demo (back to Monday 9:04 am, Maria not yet hired).
- Jump to step 1 to 10 from section 3.
- Advance time (moves the current hire to its next status).
- Presentation mode: hides the floating Demo button; the D key still opens the drawer (also `?present=1`).
- Customer selector: Northwind Labs, Harbor & Pine Outfitters, Tessel Bank. Switching resets the demo for that customer and opens Settings → Configuration.
- Release selector: M3 (complete MVP) or M4/M5/M6 future concepts. Not a customer entitlement.
- Toggle flags (same as Settings, for speed).
- Show config (renders the flags file and the active customer's profile, to explain the configuration model).

Reset restores the complete MVP defaults: customer Northwind Labs, release M3, default flags, its onboarding template, configuration v1.0, no hire.

State lives in memory and resets on reload. Wrap any localStorage use in try/catch.

## 11. Tech stack

- Vite + React + TypeScript + Tailwind CSS. React Router (hash router, so GitHub Pages works).
- No backend. No external API calls. No analytics.
- Small, readable components. A reviewer may open the code during Q&A.

```
src/
  app/            shell, routes
  components/     shared UI
  features/
    people/       list, add employee, directory
    quote/        instant answer, cost calculator
    hire-flow/    the 4-step Pebl component
    activation/   first-hire activation
    tracker/      status model, tracker, drawer
    employee/     Maria's view
    settings/     entitlements, configuration, implementation context, change requests
    alfie/        hire by intent (P2)
  config/flags.ts
  data/           company, people, countries
  data/customers/ one profile per customer (Northwind Labs, Harbor & Pine, Tessel Bank)
  demo/           presenter controls
```

## 12. Deploy

Deploy to GitHub Pages under the user's GitHub account (github.com/AngadGunbharit) as `pebl-hrconnect-embed`, with a GitHub Actions workflow. Set Vite base to `/pebl-hrconnect-embed/`. Confirm with the user before pushing or creating the repo.

## 13. Definition of done

- [ ] The full happy path in section 3 clicks through with no dead ends, in under 7 minutes.
- [ ] Toggling time_off_sync adds the Time off tab live; toggling it off removes it.
- [ ] Unlawful input is blocked with a plain-language reason (e.g. probation of 240 days in Portugal).
- [ ] Deposit-unpaid blocker shows as "Waiting on you".
- [ ] Every money figure is labeled "Estimate · illustrative".
- [ ] Reset demo returns to the starting state.
- [ ] npm run build passes with no TypeScript errors; no console errors in the browser.
- [ ] npm test (reducer state checks: seeds, activation, overlaps, sync, clock, reset) passes.
- [ ] The default MVP shows no market benchmarking; essential employment alerts still show.
- [ ] Screenshots of each P0 screen at 1440×900 checked by eye (use Playwright if available).
- [ ] Three customer profiles. Switching changes only the customer layer; the locked shared layer is identical in all three.
- [ ] The full lifecycle passes for every profile, from add employee to an approved time-off request, with no console errors and screenshots checked.
- [ ] The candidates-in-pipeline card is on Home, measured from the demo clock.
- [ ] A legal change request (for example 18 days of leave in Portugal) is refused with the reason, and nothing changes.
- [ ] No real company names or logos.
- [ ] Deployed URL works in a fresh incognito window.

## 14. Working agreement

- Build P0 end to end first, then P1, then P2. Show the user the running app after P0.
- Ask before adding dependencies beyond the stack above.
- When unsure about a product decision, choose the option that best fits the seven design rules, then note the choice in DECISIONS.md with one line of reasoning.
- The MVP scope may change. If the user edits section 5, follow the new table.
- Design direction comes from the ui-ux-pro-max skill (slate neutrals, minimal motion, SVG icons, WCAG AA), with the spec's deep teal + system fonts taking precedence.
