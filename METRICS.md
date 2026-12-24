# Metrics

TokenTrim is a **lead-generation tool** teams run a few times a year (usually after a painful API invoice or before a quarterly budget review). Daily Active Users (DAU) is the wrong metric here—success means high-intent teams completing trustworthy reports, sharing them internally, and booking calls with Meterline.

## North Star Metric

**Qualified Savings Calls Booked per Month** — specifically, calls booked by teams whose report shows **`> $1,000/month`** in realistic savings.

**Why:** This aligns user value with business value. It rewards accurate, credible audits that reach teams with real LLM spend (Meterline's ICP), rather than inflating vanity traffic or pushing tiny `$12/mo` hobby stacks into a sales funnel.

## 3 Input Metrics That Drive It

1. **Completed Report Rate** (`completed reports / unique landing visitors`)
   Measures whether cold visitors from Hacker News, X, or search actually finish describing their workload—either via plain-English intake or the manual form.
2. **High-Intent Share Rate** (`unique /r/[id] reports shared or copied / completed reports`)
   Measures trust and internal virality. Engineers only paste a cost report into Slack or an RFC if they believe the math.
3. **High-Savings Email Conversion Rate** (`email/call submissions on "big" verdict reports / "big" verdict reports`)
   Measures whether Meterline's pitch ("save another 20% with committed capacity + routing") resonates at the exact moment the user sees their savings number.

## What I Would Instrument First

Add lightweight, privacy-respecting event logging (e.g., PostHog or Plausible custom events) for five funnel steps—no session replays or personal data in analytics:

1. `intake_submitted` and `intake_result` (`ok` vs `fallback_reason`: timeout, cap, invalid JSON, disabled)
2. `report_calculated` (with `verdict`: `efficient` / `moderate` / `big`, and `line_count`—no raw prompt text)
3. `report_shared` (`channel`: `copy`, `x`, `linkedin`)
4. `lead_submitted` (`kind`: `call`, `report`, `price_alert`)
5. `public_report_viewed` (referrer domain to measure the share loop's k-factor)

## What Number Would Make Me Change Direction

- **Completed Report Rate < 15% after 300+ visitors:** The input form feels too heavy or the AI intake isn't earning trust. Action: add one-click preset templates ("Support bot", "RAG app", "Nightly batch") and prioritize CSV usage import.
- **High-Savings Email Conversion < 5% across 50+ `> $1,000/mo` reports:** Users like the calculator but don't trust the savings enough to talk to sales. Action: add side-by-side live spot-checking and link benchmark evidence directly inside the line card.
- **AI Intake Fallback Rate > 20%:** Upstream latency, quota, or schema errors are hurting the first impression. Action: simplify the output schema, tighten the prompt, or switch models.
