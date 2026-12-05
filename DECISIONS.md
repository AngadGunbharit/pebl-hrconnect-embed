# Decisions

Product choices made while building, each tied to the design rules in CLAUDE.md §4.

- **Demo clock starts Monday 15 Feb 2027, 9:04 am.** Ten business days later is Monday 1 March, so the instant answer can say "Yes: March 1 works if you submit today" (make her look good).
- **Northwind's approval chain runs before Pebl sees the hire.** The hire stays in `draft` until Dana and then Priya approve, then becomes `submitted`. The state machine's `approved_by_customer` is a separate step: Priya approving the contract (fit her setup; the company's own approvals first).
- **The deposit can be paid later.** Activation offers "Pay now" or "Pay before the contract goes out". The demo path pays later so the blocker shows as "Waiting on you: pay deposit" (blockers are first-class and owned by the customer, never Pebl).
- **Paying the deposit releases the blocker immediately.** `approved_by_customer → sent_to_employee` happens on payment, with no extra click.
- **The deposit equals one month of estimated total cost.** It's simple to explain in one sentence (answer first, commit later).
- **Maria joins the directory when she signs.** Headcount and cost include her from `signed`, with a "Starts Mar 1" tag until her start date (one workforce).
- **The Time off tab is gated only for EOR employees.** Entity employees always have it. For Maria it appears when `time_off_sync` is on, so a single toggle visibly changes her profile (configuration thesis).
- **Company policy pre-fills country terms when it is lawful.** Northwind's 25 days of leave pre-fills Portugal's leave field (above the 22-day legal floor) and is labeled "From your company policy". A policy below the floor would fall back to the legal default (above the floor, never below).
- **Probation over 90 days in Portugal is allowed only for senior titles.** Title keywords such as Senior, Staff, Lead or Principal unlock up to 180 days (guardrails explain the rule).
- **Consultant tips stay inline in the hire flow (P0).** They are behind the `consultant_alerts` flag, which is on by default. The salary tip offers a one-click fix: "Use €64,000" (act like a consultant).
- **Contractor conversion and Ask Alfie appear in Settings but are disabled ("Coming next").** Their flags exist in flags.ts, so the configuration model is complete before the features are built.
- **Native hires (Chris, Hannah) sit in the same Hiring table as Maria.** Same columns, same "whose move" language (one workforce).
- **Jump-to-step replays real reducer actions** instead of hand-written state, so the presenter's shortcuts can never show a state the real flow can't reach.
- **`?step=N` deep links** open the demo at a step. This is a presenter backup if a click goes wrong live, and it also makes the screenshots possible.
- **No Playwright dependency.** Screenshots were taken with the installed Chrome via the DevTools protocol (working agreement: ask before adding dependencies).
