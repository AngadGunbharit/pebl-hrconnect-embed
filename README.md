# Pebl × HRConnect: embedded EOR hiring prototype

A clickable prototype of Pebl's employer-of-record hiring, embedded as a native, co-branded "Hire internationally" experience inside HRConnect, a fictional HRIS. It was built for a Senior PM case study presentation.

**Live demo:** https://angadgunbharit.github.io/pebl-hrconnect-embed/

Everything runs in the browser from mock data: there is no backend and no real API calls. All figures are illustrative, not Pebl pricing or legal advice.

## Presenting

- Press **D**, or click **Demo** at the bottom right, to open the presenter controls: reset, jump to a step, advance time, toggle flags, and show the config file.
- Add `?step=N` to the URL to open the demo at step 1 to 10 of the story.

## The story

Priya, Head of People at Northwind Labs, gets a message from her CEO: hire an engineer in Lisbon by March 1. The demo follows her from Add employee to an instant cost answer, the hire flow, first-hire activation and her own approval chain. It then tracks the hire through to active, shows Maria in the directory, and ends with one Settings toggle that adds a Time off tab.

## Code tour

| Path | What's there |
|---|---|
| `src/config/flags.ts` | The three configuration layers: partner, customer, country |
| `src/features/tracker/status.ts` | The hire state machine, blockers and start-date risk |
| `src/features/quote/estimateCost.ts` | The pure cost calculator |
| `src/features/hire-flow/validate.ts` | Guardrails that explain every rule |
| `src/demo/` | Presenter controls and jump-to-step seeds |
| `DECISIONS.md` | Product choices and the reasoning behind each |

## Run locally

```bash
npm install
npm run dev
```

Stack: Vite, React, TypeScript, Tailwind CSS and React Router (hash router).
