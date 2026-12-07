# Decisions

Product choices made while building, each tied to the design rules in CLAUDE.md §4.

- **Demo clock starts Monday 15 Feb 2027, 9:04 am.** Ten business days later is Monday 1 March, so the instant answer can say "Yes: March 1 works if you submit today" (make her look good).
- **Northwind's approval chain runs before Pebl sees the hire.** The hire stays in `draft` until Dana and then Priya approve, then becomes `submitted`. The state machine's `approved_by_customer` is a separate step: Priya approving the contract (fit her setup; the company's own approvals first).
- **The deposit can be paid later.** Activation offers "Pay now" or "Pay before the contract goes out". The demo path pays later so the blocker shows as "Waiting on you: pay deposit" (blockers are first-class and owned by the customer, never Pebl).
- **Paying the deposit releases the blocker immediately.** `approved_by_customer → sent_to_employee` happens on payment, with no extra click.
- **The deposit equals one month of estimated total cost.** It's simple to explain in one sentence (answer first, commit later).
- **Maria joins the directory when she signs, in an "Upcoming" group with a "Starts Mar 1" tag, but counts in active headcount only once she starts (status `active`).** Before that, her cost shows as committed, not active (updated in round 2, item 5; one workforce, honest numbers).
- **The Time off tab is gated only for EOR employees.** Entity employees always have it. For Maria it appears when `time_off_sync` is on, so a single toggle visibly changes her profile (configuration thesis).
- **Company policy pre-fills country terms when it is lawful.** Northwind's 25 days of leave pre-fills Portugal's leave field (above the 22-day legal floor) and is labeled "From your company policy". A policy below the floor would fall back to the legal default (above the floor, never below).
- **Probation over 90 days in Portugal is allowed only for senior titles.** Title keywords such as Senior, Staff, Lead or Principal unlock up to 180 days (guardrails explain the rule).
- **Consultant tips stay inline in the hire flow (P0).** They are behind the `consultant_alerts` flag, which is on by default. The salary tip offers a one-click fix: "Use €64,000" (act like a consultant).
- **Ask Alfie appears in Settings but is disabled ("Coming next") until P2.** Its flag already exists in flags.ts, so the configuration model is complete before the feature is built.
- **Native hires (Chris, Hannah) sit in the same Hiring table as Maria.** Same columns, same "whose move" language (one workforce).
- **Jump-to-step replays real reducer actions** instead of hand-written state, so the presenter's shortcuts can never show a state the real flow can't reach.
- **`?step=N` deep links** open the demo at a step. This is a presenter backup if a click goes wrong live, and it also makes the screenshots possible.
- **No Playwright dependency.** Screenshots were taken with the installed Chrome via the DevTools protocol (working agreement: ask before adding dependencies).

## P1

- **Maria's view lives outside the HRConnect shell, at `/employee`.** It shows a 390px phone next to a short presenter caption, and a single "See what Maria sees" button in the tracker drawer opens it (one workforce, shown from her side).
- **The first thing Maria reads answers "Who do I work for?"** The answer is Northwind Labs, with Pebl named as the legal employer in the second sentence (one workforce).
- **Signing means typing your exact full name and confirming you've read the contract.** That's enough friction to feel real without a fake e-signature vendor.
- **Consultant alerts come from one pure function, `computeAlerts(state)`.** They show on the bell and on Home, only when `consultant_alerts` is on. Each alert names the problem, explains it plainly and links to the fix (act like a consultant).
- **The salary alert stays visible until the contract is signed.** After that, the salary can't change, so the advice would be noise.
- **Contractor conversion stops at "Request conversion".** It doesn't start a second tracked hire, which keeps the single-hire demo story intact. The modal explains the steps and says nothing is committed until the contract is approved (answer first, commit later).
- **Risk uses five plain signals** (full time, over a year, managed daily, company equipment, exclusive). Three or more is high risk, so the panel can see why the score came out that way.

## Round 2 (NEXT_STEPS.md)

### 1. Maria's employee experience
- **Maria's five tasks are stored on the hire record (`tasksDone`), not in separate UI state.** Her phone and Priya's tracker read the same field, so "Waiting on Maria: 2 of 5 tasks left" can never drift (one workforce).
- **Finishing all five tasks after signing moves the hire to `onboarding` and shows "Ready for day one".** If she's already onboarding, the status stays and the copy changes.
- **Advance time past signing counts as Maria finishing her tasks.** The presenter can skip her flow without leaving the tracker in an odd state.
- **Task forms are pre-filled with obviously fake sample values.** One tap submits, and no real-looking personal data is shown on screen.
- **The sensitive-data note appears on the checklist and on the bank and ID forms.** That's where Maria actually types those details.
- **The laptop task is gone from Maria's list.** Shipping the laptop is Northwind's job, so her list is exactly the five Pebl tasks.
- **Notice is shown as "30 days from you during your first 2 years".** It's illustrative, in plain words, not a legal formula.

### 2. Time-off workflow
- **One request record serves Maria, Sam and Priya (`state.timeOffRequests`).** Her balance, the HRConnect Time off page and her profile all read from it, so the numbers always agree.
- **Approval goes to the employee's manager (Sam), matching Northwind's existing time-off rule.** Priya sees the request as an admin, so her setup carries over (fit her setup).
- **With Time off sync off, Maria's request is emailed to Sam and nothing appears in HRConnect.** The page keeps its prompt to turn sync on, which makes the flag's value visible.
- **Her balance uses company policy (25 days) when that's above the Portuguese floor (22), and says so.** Customers configure above the legal floor, never below it.
- **Requests before the start date or beyond the balance are blocked, with the rule explained in plain words.**
- **The Portugal accrual tip is labeled "illustrative".** It's advice, not legal guidance.
- **The pending-request demo is an optional branch (step 11), not part of the main path.** The main story stays under 7 minutes.

### 3. Integration health
- **Sync events are recorded by one wrapper around the reducer (`recordSync`), not by each screen.** Every status change, task and time-off decision produces an event the same way, whether it comes from a click or a demo seed.
- **HRConnect screens read `confirmedHire()`, meaning the last status Pebl delivered.** That covers the tracker, drawer, directory, Home, nav badge and alerts, so HRConnect never shows a status Pebl hasn't confirmed. Maria's Pebl view shows the real status, because Pebl is the source.
- **Events are delivered in order. After one fails, later ones queue behind it and catch up together on retry.** HRConnect can never skip a step in a hire.
- **Each event has a stable id, so a retry, or a second click on Retry, changes nothing that was already delivered.** Retries are safe to repeat.
- **A failure retries automatically after 8 seconds, and "Retry now" is always there.** It's long enough for the panel to see the delay, short enough not to stall the demo.
- **Priya reads plain sentences ("Maria's contract is ready for your approval"). The technical name and event id sit underneath in small mono text.** It speaks to both the HR buyer and the integration engineer.
- **The delay is shown in amber as "Sync delayed", never red, and never as an error code.** Nothing is lost, and the copy says so.
- **"Simulate sync failure" lives in the Demo drawer, and step 12 opens the tracker already delayed.** The failure story is an optional branch, not part of the main path.

### 4. Feasibility tiers
- **Feasibility comes from one pure function, `assessFeasibility(country, inputs)`.** The instant answer, the review step and the Nigeria banner all call it, so the answer can't differ between screens.
- **Specialist review is blue, not red.** It's a route to hiring, not a refusal, and the specialist is one click away on the card.
- **Visa sponsorship moves the earliest start to a range: base earliest plus 4 to 8 weeks (Mar 29 to Apr 26).** The original March 1 is shown struck through, with a line Priya can repeat to her CEO (make her look good).
- **Below-median salary is a condition, not a block.** It's lawful, so the fix is advice ("similar companies offer close to €68,000"). The default €60k demo hire therefore lands on amber, matching the consultant alert.
- **The review step offers a one-click fix, "Use Mar 29, the earliest likely start", instead of blocking submit.** A specialist confirms the final date, so Priya isn't stuck.
- **Right to work can be set on the instant answer and carries into the hire flow (`?rtw=`).** Priya answers once (answer first, commit later).
- **Nigeria has no instant-answer page, so its tier shows in the assisted banner on Add employee.** Its earliest start is a range: the usual lead time plus the 5 to 7 business days a specialist needs.
- **Step 13 opens the instant answer with sponsorship selected.** It's an optional branch for the panel.

### 5. Active vs upcoming headcount
- **Active headcount counts only people who have started. A signed hire is "upcoming" and their cost is "committed".** Home reads "400 active · 1 upcoming" after signing and "401 active" from March 1, so Priya never reports a number to her CEO that isn't true yet.
- **One selector (`useWorkforce`) returns active, upcoming and both costs.** Home, People, Reports and the sidebar all read it, so the counts can't disagree.
- **Cost is shown monthly on People (active monthly cost plus "Committed: +$X a month from Mar 1") and annually on Reports, where the totals live.** Upcoming hires get a note under the table instead of a row.
- **The two native demo hires are now pre-signature (offer sent, offer approved).** That keeps "1 upcoming" exactly Maria and gives Home's attention list an entity item that's Priya's move.

### 6. Home overview
- **Home stays HRConnect's page. Pebl appears only as a small "Global employment powered by Pebl" text mark on the Expand card.** It's her system, not a vendor dashboard (fit her setup).
- **The CEO message stays at the top left, with "Expand your workforce" beside it.** Step 1 of the demo still opens on the question, and the answer is one click away.
- **"Needs your attention" mixes entity hires, the EOR hire, pending time off and sync delays in one list.** Each row has a whose-move badge, Priya's moves are sorted first, and every row opens the right place (one workforce).
- **The Hiring nav badge counts the same "your move" items as Home ("2 for you"),** so the two never disagree.
- **"Upcoming hires" counts everyone hired but not started (offers out plus Maria), while "Active employees" notes the signed-but-not-started count.** That matches item 5's rule.
- **Workforce-by-country bars come from `entityWorkforce` in `src/data/company.ts` (US 318, UK 82, which sums to 400).** Reports uses the same data. Portugal appears only once Maria is active, and before that it's a "+1 upcoming" line.
- **The bars carry no "Estimate" tag, because they show headcount, not money.**

## Visual polish and branding

- HRConnect gets a drawn logomark (an "H" whose crossbar links two people): it's a fictional brand, so it can have a real identity. Pebl stays a plain-text co-brand mark, per §9.
- Section titles are sentence case, not small grey capitals: easier to read on a projector. Table column headers keep capitals.
- Avatars get one stable color per person, so the directory reads like a real company, not a wireframe.
- The sidebar promise is "Hire where you have no entity", not a country count: we don't state Pebl coverage numbers we haven't verified.

## Taste pass (design-taste-frontend review)

- The screen is 90 to 95% neutral: a warm ink and paper scale replaces Tailwind's default cool slate (redefined once in tailwind.config.js, AA pairs rechecked). Teal is kept for the logo, the main button, links, focus and the current-page marker. Default slate-on-white is what made it read as generated.
- The sidebar moved from dark teal to the paper ground, so the accent stays scarce.
- No shadowed or gradient buttons, no gradient cards or bars, no drawn decoration. Buttons step on hover and move 1px on press; linked person cards lift 2px.
- Home lost its three KPI cards with icon chips (the "strip of figures" pattern). Headcount lives in the Workforce panel with its bars; hires in progress sit on the attention list header. People keeps its three figures (the spec asks for headcount and cost) in one panel split by hairlines.
- Alerts are white panels with a coloured edge and icon, words in ink. The feasibility verdict on the quote stays the one tinted box: it's the answer.
- The sparkle icon (the stock "AI" glyph) became a lightbulb for advice. Section labels, table headers and tags are sentence case; nothing is under 13px.
- Pages don't animate on navigation; only drawers and dialogs do.
- Copy: the "No account, no sales call…" line is kept once, on the instant answer. The two mock employees whose names are on the generic default-name list were renamed; names from the brief stay.

## he2.ai as a reference (light theme kept)

- The user chose to stay light and borrow he2.ai's type, buttons and spacing, not its dark theme: tables and forms read best light on a projector.
- Typeface: Fustat (SIL OFL 1.1), chosen by the user in place of the spec's system fonts. Self-hosted in src/assets/fonts (37 KB, latin and latin-ext) with its licence; no runtime call to a font service. System fonts stay as the fallback, and the embedded Pebl flow inherits it through the partner theme token.
- Page titles 34px at -0.03em; section titles 17px; body weight 450 (variable font) so small grey text holds up on a projector.
- Buttons are pills; badges keep small corners so they don't read as buttons. Radius 14px.
- No tabular figures: Fustat's tnum also makes spaces and punctuation fixed-width.
- Taken from the reference: proportions, type treatment, pill buttons, hairlines, spacing. Not taken: its code, copy, imagery, dark theme or effects.

## Dark mode

- A sun/moon switch in the header. Light by default so the demo opens the same way every time; the choice is saved in localStorage (try/catch).
- Built as a theme system, not per-screen overrides: every colour is a CSS variable of "r g b" channels with a light and a dark value (scripts/gen-theme-colors.mjs writes src/theme-colors.css). Tailwind's opacity modifiers still work.
- Dark neutrals are near-black and off-white, after he2.ai. Status tints become dark tints with light text.
- Teal fills keep the partner colour in both modes, so the primary button is HRConnect teal everywhere; teal text gets a light teal on dark. The partner theme now writes a stylesheet (both modes) instead of inline styles, so HRConnect's teal still drives the embedded Pebl component.

## Portraits

- The user chose Unsplash stock portraits over drawn ones. 19 people get a face, matched to name, role and city; clinical shots (scrubs, masks) left out.
- Downloaded once from Unsplash's image CDN (free-licence photos only; Unsplash+ is served elsewhere), face-centred at 128px WebP, self-hosted in src/assets/people (168 KB). No runtime calls to Unsplash.
- Unsplash's site blocks automated search, so photographer names couldn't be looked up; the Credits page lists each photo's Unsplash id and the licence, and says plainly that the people pictured are not Northwind Labs staff. The Unsplash License doesn't require attribution.
- Avatars are decorative (alt=""): the name is always written beside them. No portrait, initials as before.

## Languages

- A language picker in the header: English (default), Español, Português (Portugal), हिन्दी. Saved in localStorage (try/catch); the demo always opens in English unless the presenter chose otherwise.
- Homegrown dictionary (src/i18n), no new dependency: `t()` for text, `tr()` for sentences holding links or bold words, `tp()` for plurals via Intl.PluralRules. English is typed `as const`, so a missing key in es/pt/hi fails the build.
- Dates, numbers, money and country names come from Intl in the chosen locale (€ after the number in es/pt, lakh grouping not used for EUR). Hindi keeps Intl's own "am/pm".
- Customer data stays in Northwind's language: names, job titles, departments, cities, entity names. Changing the UI language doesn't rewrite someone's HRIS records.
- Country rules in flags.ts read their plain-language reasons through `t()` getters, so the config file stays the single source and still renders in each language.
- The sync event log stores a message key and values, not text, so past events re-render when the language changes.
- Translations were machine-drafted and not reviewed by native speakers; the Credits page says so. Hindi uses the system Devanagari font, since Fustat has no Devanagari glyphs.

## Final MVP alignment (M3)

- Essential alerts are not a flag. Deposit blockers, contract approval, factual start-date risk and the time-off rollout always show: employment can't proceed without them. `consultant_alerts` is gone.
- Market intelligence (pay benchmarks, benefit adoption, "what similar companies do") moved behind `market_insights`, a future concept (M4), off by default. The benefit itself stays offerable; only the adoption statistics are hidden. The feasibility check drops its pay-benchmark condition in the MVP; legal minimums still apply.
- Releases are a presenter setting, separate from customer entitlements: a concept needs its release shown and its flag on. This keeps "what we've built" apart from "what this customer bought".
- Contractor conversion (M5) and Ask Alfie (M6) are labelled future concepts; their code is unchanged.
- Time off sync is on by default and framed as a controlled rollout of a required MVP capability. Off pauses the rollout: approvals fall back to email, nothing is lost.
- Company onboarding (ANG-60) is a second track on the same hire, from a versioned template pinned to the hire. It re-pins to a new template only until the hire finishes a company task, so a checklist never changes under her. Statutory task ids can't be reused, so a template can't replace them.
- Employee-owned company tasks are done in Maria's Pebl view and reach HRConnect as sync events; manager and IT tasks are marked done in HRConnect, so they need no event.
- HRConnect shows task completions only once delivered, like statuses: a failed sync keeps the last confirmed state.
- Manager approval and Pebl's payroll confirmation are two steps. Advance time performs the confirmation; balance is deducted once, at approval.
- Activation and approval order are enforced in the reducer, not just the screens, so Advance and deep links can't skip them.
- Sharing an estimate stores a snapshot (salary, totals, rate, time) so Finance's number doesn't move if Priya edits the salary afterwards.
- Presentation mode hides the floating Demo button and is saved per browser; it isn't demo state, so Reset doesn't turn it off.
- `npm test` runs reducer-level checks bundled with the esbuild that ships with Vite: no new dependency.

## Customer profiles (same core, different workflow)

- Three fictional customers live in src/data/customers: Northwind Labs (software, 400), Harbor & Pine Outfitters (retail, 1,200), Tessel Bank (financial services, 650). One file each, so the panel can read a profile.
- A profile holds only the customer layer: company details, approval rules, onboarding template, leave policy, learning system, implementation documents. Country rules, contracts, statutory tasks and payroll stay in flags.ts and are shared, so switching can't change them. A state check compares the shared layer across all three.
- The active customer is a module-level pointer read through getters (`customer`, `company`, `{company}` in every sentence), the same pattern as the language picker. Every screen follows a switch without threading the customer through props.
- Switching customers is a reset for that customer: a half-finished Northwind hire never turns into a Tessel one. Reset demo goes back to Northwind, the default.
- The cast (Priya, Dana, Sam) is shared across profiles so the panel follows one story; only the company around them changes. Tessel adds Grace Okafor (Compliance), with a stand-in Unsplash portrait like the others.
- Harbor & Pine's rule compares base salary rather than full cost, as a retailer budgets. That puts Maria (€60,000 ≈ $64,800) under its $70,000 line, so the three customers show one-, two- and three-step chains.
- The approval chain is set on the hire when the draft is saved, so a configuration change can't move the goalposts mid-approval.
- Each template task has an owner and a due day. An approved change can add a task for one department (Harbor's forklift module skips an engineer).
- Configuration versions start at v1.0 (go-live). Each approved change adds a minor version, with its requirement, decision and tests appended to the documents. Changes are per customer and reset with the demo.
- Implementation documents (requirements, mappings, decisions, tests, change history) stay in English, the implementation team's working language, like names and job titles. The screens around them are translated.
- The AI change request is deterministic: no model call. It refuses anything below the legal floor, or touching pay, contributions or the contract, with the reason. A request that matches the customer's preset gets a drafted change, and anything else goes to a specialist. Nothing changes until a person approves.
- Home shows candidates in pipeline (Maria once submitted, Chris Allen, Hannah Wright): business days per phase from candidate selected to ready to start, on one scale, measured from the demo clock. The earlier Today 24 / MVP 16 / Tuned 11 targets were removed: future states don't belong on a customer's Home. Phase colours are fixed teal tones so they stay distinct in dark mode.
- The role-based learning plan is a future concept card on the employee profile; no LMS is connected.
- P0-4 ran in headless Chrome through the existing DevTools-protocol script rather than Playwright, to avoid adding a dependency.
- Time off opens with real work waiting: Lauren Byrne (Priya's report) asks for 3 days and Priya approves or declines it in HRConnect; Owen Price's request waits on Tom and is read-only for her. Entity leave is HRConnect's native flow with no Pebl step, kept apart from Maria's EOR requests, which still go manager → Pebl payroll.
- Pending requests Priya decides show in the bell and as "1 for you" on Time off; Maria's pending request shows in the bell too, labelled as waiting on Sam.
- The org chart (People → Org chart, also from Priya's name in the top bar) starts from the signed-in user's seat (manager, you, team) and then shows the whole tree. Maria sits under Sam with the same card and an "EOR · Pebl" tag: one workforce.
- The CEO's ask is a Hiring request card on Home (an action item with "Waiting on you" and Start hire), not a chat bubble: HR systems take hiring requests, not chat. "Received by email" hints that requests arrive from where people already work, without naming or integrating a real mail or chat product. Start hire opens Add employee with Portugal chosen.
- No mail or chat integration in the prototype: it proves nothing about the embedded hire, needs external calls, and would name real products. Notification channels are a Q&A answer (a per-customer setting).
