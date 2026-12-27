# TokenTrim — LLM Cost Optimizer

TokenTrim helps engineers and founders find out what their LLM API bill should actually be, without spreadsheets or guesswork. Describe your workload in plain English (or enter it manually) and get an instant, deterministic breakdown of cheaper models, prompt caching, batch pricing, routing, and committed-capacity savings—with a shareable report link.

Built for the Meterline Round 1 assignment.

## Deployed

- **Live URL:** https://llm-cost-optimizer-brown.vercel.app/
- **Hosting:** Vercel (Next.js App Router, auto-deployed from `main`)
- **Demo video:** [TokenTrim demo, 3:35](https://www.loom.com/share/39cbfe05308d47d7a5a4e2f40f404a66)

## Screenshots

### 1. Landing Hero
![TokenTrim landing hero](./docs/screenshots/01-hero.jpg)

### 2. Plain-English AI Intake
![Plain-English AI-assisted workload intake](./docs/screenshots/02-intake.jpg)

### 3. Cost Breakdown Headlines
![LLM cost report headline numbers](./docs/screenshots/03-cost-report.jpg)

### 4. Monthly Savings by Lever
![Monthly savings by lever breakdown chart](./docs/screenshots/04-lever-chart.jpg)

### 5. Dynamic Shareable Open Graph Card (`/r/[id]/opengraph-image`)
![Dynamic Open Graph share preview card](./docs/screenshots/05-og-card.jpg)

## Quick Start

### 1. Install & run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The app works out of the box with no API keys:
- Without `GEMINI_API_KEY`, the AI intake gracefully falls back to the manual form.
- Without `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`, an in-memory store is used (data resets on restart).
- Without `RESEND_API_KEY`, emails are logged to the server console instead of sent.

### 2. Run checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 3. Deploy (Vercel + Supabase + Resend)

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
2. Import this repo into Vercel.
3. Add the environment variables below in Vercel Project Settings → Environment Variables.
4. Set `NEXT_PUBLIC_SITE_URL` to your production URL so emails and Open Graph tags point to the live site.
5. Deploy.

### Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables plain-English AI intake via Gemini API. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite`. |
| `LLM_DAILY_CAP_USD` | Optional | Hard daily spend cap in USD (clamped to `≤ 5`, defaults to `1`). |
| `AI_INTAKE` | Optional | Set to `off` to disable AI intake (kill switch). |
| `SUPABASE_URL` | Prod | Supabase project URL for reports, leads, rate events, and LLM spend tracking. |
| `SUPABASE_SERVICE_ROLE_KEY` | Prod | Server-only service role key (never exposed to the client). |
| `RESEND_API_KEY` | Optional | Sends transactional emails with the report link via Resend. |
| `EMAIL_FROM` | Optional | Verified sender address (e.g. `TokenTrim <reports@yourdomain.com>`). |
| `NEXT_PUBLIC_SITE_URL` | Prod | Base URL used in report links, emails, and OG metadata. |
| `IP_HASH_SALT` | Prod | Random string used to salt SHA-256 hashes of client IPs for rate limiting. |

## Decisions (5 Trade-offs)

1. **Deterministic cost engine, AI only for intake.** Using an LLM to calculate costs or pick models adds latency, nondeterminism, and hallucinated math. Keeping the LLM strictly inside `/api/intake`—with Zod validation and a manual fallback—means the tool stays trustworthy and works even when AI is turned off.
2. **Strict sequential lever ordering (no double-counting).** Levers apply in a fixed order: `downgrade → routing → caching → batch`. Each lever is priced on the output of the previous one, so `current - optimised == downgrade + routing + caching + batch` always holds. We also refuse to stack caching and batch discounts on the same request because providers differ on whether they combine.
3. **Zero-JS CSS bar chart instead of a charting library.** The lever chart in `src/components/LeverChart.tsx` uses plain HTML/CSS bars. It ships zero extra client JS, keeps mobile Lighthouse Performance high, and is naturally screen-reader friendly.
4. **On-demand report persistence.** Calculating savings runs purely in the browser with `localStorage` persistence so users get instant feedback with zero login or database writes. A public report row in Supabase is only created when the user clicks Share or submits their email, cutting spam and unnecessary storage.
5. **Fail-closed spend cap, fail-open rate limit.** On the LLM endpoint, if we cannot read `llm_spend`, we block AI calls (fail closed) so visitors can never blow past the `$5/day` budget. On the rate limiter, if storage briefly errors, we allow the request and log the error (fail open) so a transient DB hiccup doesn't break the whole form.

## User interviews

I did not run calls. I posted the same seven questions in r/LLMDevs and r/developersIndia and got written replies from seven people, all of whom pay for LLM APIs or build with them. Every reply is quoted verbatim, with the question it answers, in [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md).

- Seven respondents, ten replies, including one person who answered twice with numbers that contradict each other. The contradiction is tabulated rather than smoothed over.
- Nobody volunteered a name, company or spend figure, and I did not ask for one.
- What changed in the build because of them: the defaults for repeated prefix and attempts, the assumptions line on the report, and counting failed or empty responses as cost.
