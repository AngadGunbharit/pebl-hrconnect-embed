# NEXT_STEPS.md: round 2 of the prototype

Read CLAUDE.md and DECISIONS.md first. This file adds six improvements from a review of the current build. The principle for this round: **go deeper into the existing journey, not wider.** Make Priya able to hire Maria, make Maria able to join, and make both able to manage employment without switching platforms.

Do **not** add more countries, contractor conversion, Ask Alfie or new settings in this round.

Work in the order below. After each item: `npm run build` passes, the happy path still works, Reset demo still works, and add one line per product choice to DECISIONS.md.

---

## Guardrail: the demo still runs in 7 minutes

The main path in CLAUDE.md §3 must stay under 7 minutes. New work is reached as **optional branches** the presenter can open if asked ("Want to see what happens when a sync fails?"). Add each new branch to the Demo drawer and to `?step=` deep links. As today, jump-to-step must replay real reducer actions, never hand-written state.

---

## 1. Maria's employee experience (critical)

Today there is no employee view (`src/features/employee/` doesn't exist). Build it.

- **Route** `/employee`, rendered inside a 390px phone frame on a neutral background. Open it from the tracker drawer ("View as Maria") and from the Demo drawer.
- **Welcome screen:** "Welcome to Northwind Labs, Maria." Under it, a plain answer to "Who do I work for?": *"You work for Northwind Labs. Pebl is your legal employer in Portugal, which means Pebl runs your contract, payroll and benefits under Portuguese law."* Show her named Pebl HR specialist with a "Book welcome call" button.
- **Contract:** a summary card first (role, start date, salary in 14 payments, leave days, probation, notice), then "Read full contract" (mock text is fine, clearly a sample). Signing = type full name + confirm checkbox + Sign. Dispatches the existing `signContract` action. Only available once status is `sent_to_employee`.
- **Onboarding checklist:** Personal details, Bank account, Tax number (NIF), ID and right to work, Benefits enrollment. Each opens a tiny mock form and completes on submit. Progress bar. When all are done, the hire moves to `onboarding` (or stays there and shows "Ready for day one").
- **State:** add reducer actions such as `completeEmployeeTask`. Priya's tracker must reflect Maria's progress live ("Waiting on Maria: 2 of 5 tasks left").
- **Copy rule:** sensitive data (bank, ID) is entered here, in Pebl's flow. Add a one-line note: "Your bank and ID details go to Pebl only. Northwind Labs sees that they're complete, not the details."

**Done when:** you can go from `sent_to_employee` to "Ready for day one" entirely in Maria's view, and Priya's tracker updates at each step.

## 2. A complete time-off workflow (critical, explicit case requirement)

Today `TimeOffPage` lists approved leave only. Build the full loop when `time_off_sync` is on:

1. **Maria requests leave** in her employee view: dates, type (Annual leave), live count of working days, her balance before and after.
2. **Her manager approves in HRConnect.** Sam Rivera is her manager. Use Northwind's existing rule: the manager approves time off. Add a "Pending approval" section to `TimeOffPage` and an approve/decline action. Priya sees it too.
3. **Balance updates** in Maria's view and on her profile's Time off tab.
4. **Sync to Pebl:** after approval, show "Synced to Pebl payroll · just now" on the request (ties into item 3).

Rules:
- Entitlement comes from company policy (25 days), shown as "From your company policy", never below Portugal's 22-day floor.
- Validation: can't request more than the balance; can't request dates before her start date.
- Consultant tip (illustrative, label it so): in Portugal, leave in the year of hire accrues at 2 working days per full month worked, up to 20, and can generally be taken after 6 months. Show it as a tip on the request form, not a hard block.
- When `time_off_sync` is off: Maria requests leave in her Pebl view and the request is approved by email link; HRConnect shows nothing. Keep today's "Turn on Time off sync" prompt.

**Done when:** request → approve → balance updated → synced, with the flag on; and the flag off still behaves as today.

## 3. Integration health (high value for an Integrations PM)

Make the sync between HRConnect and Pebl visible and recoverable.

- Every synced object shows a small status line: **"Synced · 2 min ago"**, **"Syncing…"**, or **"Sync delayed: retrying"**. Use it on the tracker drawer, Maria's profile, and time-off requests.
- **Settings → Integrations** (new card or tab): connection status (Healthy / Degraded), last sync time, and an event log of the last ~10 events in plain language with their technical name in small text (e.g. "Maria signed her contract · `hire.status_changed`"). Each failed event has a Retry button.
- **Demo control: "Simulate sync failure."** The next status change fails to reach HRConnect. The tracker then shows the **last confirmed status** with "Sync delayed. We'll retry automatically. Nothing is lost." After a few seconds (or on Retry), it succeeds and catches up.
- Product rules to show, not tell: failures are visible and owned; Priya sees plain language, never error codes; HRConnect never shows a status Pebl hasn't confirmed; retries are safe to repeat.

**Done when:** you can simulate a failure, see it in the tracker and in Settings → Integrations, retry, and watch everything catch up.

## 4. Hiring feasibility tiers (customer certainty)

Replace yes/no feasibility with three outcomes, computed in one pure function (e.g. `assessFeasibility(country, inputs)`):

| Outcome | When | What Priya sees |
|---|---|---|
| **Eligible** | Self-serve country, local national or existing right to work | Green. Earliest start as today |
| **Eligible with conditions** | e.g. probation over 90 days needs a senior title; salary below market median | Amber. The condition, in plain language, and the fix |
| **Specialist review needed** | Visa sponsorship needed, or an assisted country (Nigeria) | Blue (not red). "A Pebl specialist will review this hire." Earliest start becomes a **range** |

- Fix the gap: visa sponsorship currently only shows a warning. It must move the earliest start date (use 4 to 8 weeks, shown as a range, e.g. "Mar 29 to Apr 26") and set the tier to specialist review.
- Show the tier on the instant answer (`QuotePage`) and on the review step of the hire flow.

**Done when:** choosing "Needs visa sponsorship" changes the tier and the start-date range on the instant answer, and the March 1 promise is visibly no longer safe.

## 5. Separate active headcount from upcoming hires (data integrity)

Today `workforce.ts` adds Maria to headcount at `signed`. Change it:

- **Active headcount** counts people whose start date has passed (status `active`).
- **Upcoming** counts signed hires who haven't started. Maria appears in the directory with a "Starts Mar 1" tag in an "Upcoming" group, not in the active count.
- Cost: show **active monthly cost** and **committed cost** (upcoming hires) separately.
- Apply everywhere headcount appears (Home, People, Reports). Update the DECISIONS.md line that says "Maria joins the directory when she signs" to the new rule.

**Done when:** after signing, Home shows "400 active · 1 upcoming"; after Advance time past March 1, it shows "401 active".

## 6. Workforce overview on Home (one workforce)

Extend the existing `HomePage`. It is HRConnect's home, **not** a Pebl dashboard.

- **KPI row:** Active employees, Countries, Upcoming hires.
- **Needs your attention:** one list mixing entity and EOR items, each with whose move it is (e.g. "Maria Costa · Portugal · Contract awaiting your approval · Target start Mar 1" and "Chris Miller · United States · Onboarding documents pending"). Clicking opens the right place.
- **Workforce by country:** a simple horizontal bar per country from the data (US, UK, and Portugal once Maria is active). Derive the US/UK split from `src/data/` (add it there if missing; it must sum to 400).
- **Expand your workforce:** "Hire in countries where you don't have an entity." with a **Hire internationally** button, and a small "Global employment powered by Pebl" text mark.
- Keep the CEO message card at the top for step 1 of the demo.

**Done when:** Home tells Priya, at a glance, what needs her, where her people are, and how to grow, with domestic and international employment in one view.

---

## Final check for this round

- [ ] Main happy path still under 7 minutes; Reset demo works.
- [ ] New branches reachable from the Demo drawer and `?step=` links: Maria's view, time-off request, sync failure, visa sponsorship.
- [ ] Every money figure still labeled "Estimate · illustrative"; the Portugal leave-accrual tip labeled illustrative.
- [ ] `npm run build` clean; no console errors.
- [ ] Screenshots at 1440×900 of: Home, instant answer with each feasibility tier, tracker with a sync delay, Settings → Integrations, Time off with a pending request; and Maria's welcome, contract and checklist at 390px.
- [ ] DECISIONS.md updated.
- [ ] Ask before pushing to GitHub.
