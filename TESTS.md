# Automated Tests

## How to Run

```bash
npm test
```

For watch mode during development:

```bash
npm run test:watch
```

Vitest configuration lives in [`vitest.config.ts`](./vitest.config.ts). CI runs lint, type-check, and all tests on every push and pull request to `main` via [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Test Inventory (31 tests)

### Cost Engine — [`tests/engine.test.ts`](./tests/engine.test.ts) (11 tests)

1. **`1-3. GPT-4o baseline equals $675/month ($375 input + $300 output)`** — verifies input cost (`$375`), output cost (`$300`), and total monthly spend (`$675`) for 100k req/mo, 1,500 in / 300 out.
2. **`4. zero requests produce zero cost and zero savings`** — ensures zero traffic yields `$0` everywhere.
3. **`5. zero caching produces zero caching savings`** — ensures `cachedPrefixPct: 0` yields `$0` caching savings.
4. **`6. zero batch eligibility produces zero batch savings`** — ensures `batchablePct: 0` yields `$0` batch savings.
5. **`7. model downgrade uses the cheapest eligible model and respects quality tier`** — verifies `pickDowngrade()` never selects legacy models, respects tier constraints, and uses exact unit pricing.
6. **`8-9. never double-counts levers and savings never exceed original cost`** — asserts `currentMonthly - optimisedMonthly === downgrade + routing + caching + batch`, monotonically non-increasing stages, and `savings <= currentMonthly`.
7. **`10. multiple workload lines produce the exact combined total`** — verifies summed monthly spend, optimised spend, monthly savings, and annual savings across two different providers/tasks.
8. **`applies caching using provider cache read/write rates and respects models without caching`** — verifies Anthropic cache write/read math and confirms models without caching (`mistral-large`) get `$0` caching savings.
9. **`applies batch pricing only to deferrable traffic and respects models without a batch API`** — verifies `deepseek-chat` (`batchDiscount: 0`) gets `$0` batch savings while `gpt-5` halves cost at 100% batchable with 0% caching.
10. **`handles negative, NaN, and out-of-range numeric inputs safely`** — verifies `clamp()` prevents negative or `NaN` totals.
11. **`classifies reports as efficient (<$50/mo) and big (>$1,000/mo) with flat 20% Meterline discount`** — checks verdict thresholds and the separate 20% Meterline committed-capacity calculation.

### LLM Intake Validation — [`tests/intake.test.ts`](./tests/intake.test.ts) (10 tests)

12. **`parses valid structured JSON and strips duplicate inferred entries`** — verifies valid multi-line payloads parse and deduplicate `inferred`.
13. **`handles JSON wrapped in markdown code fences`** — confirms ```` ```json ... ``` ```` wrappers are stripped before `JSON.parse`.
14. **`rejects non-JSON text cleanly without throwing`** — confirms prose responses fall back cleanly.
15. **`rejects unknown modelId values that are not in the catalog`** — confirms hallucinated IDs fail Zod validation.
16. **`rejects out-of-range percentages and empty lines array`** — rejects `cachedPrefixPct: 150` and `lines: []`.
17. **`Test A: preserves exact GPT-4o customer support chatbot values`** — asserts `gpt-4o`, `chat`, `good`, `50000`, `2000` in / `500` out, `40%` prefix, `0%` batchable, `inferred: []`.
18. **`Test B: preserves exact GPT-4o document summarization values and maps High quality to frontier`** — asserts `gpt-4o`, `summarisation`, `frontier`, `25000`, `6000` in / `800` out, `30%` prefix, `90%` batchable, `inferred: []`.
19. **`Test C: preserves exact Claude Sonnet 4.5 code generation values and maps Highest / Premium to frontier`** — asserts `claude-sonnet-4-5`, `code`, `frontier`, `15000`, `3500` in / `2000` out, `15%` prefix, `5%` batchable, `inferred: []`.
20. **`marks null fields as inferred instead of silently pretending they were extracted`** — verifies `null` fields fall back to defaults and are flagged in `inferred`.
21. **`rejects unrecognized explicit current_model instead of substituting another model`** — ensures unknown explicit models fail validation instead of silently switching providers.

### Share URL Builder — [`tests/url.test.ts`](./tests/url.test.ts) (7 tests)

22. **`uses NEXT_PUBLIC_SITE_URL when set (stripping trailing slash)`** — verifies env origin takes precedence and strips trailing slashes.
23. **`falls back to x-forwarded-proto and host headers when NEXT_PUBLIC_SITE_URL is missing`** — verifies production share links derive from incoming proxy headers.
24. **`prefers x-forwarded-host when present and handles comma-separated proxy headers`** — verifies multi-hop proxy headers take the first value.
25. **`never returns a localhost URL when the incoming request came from a non-localhost host`** — prevents leaking a `localhost` env URL onto production requests.
26. **`uses http://localhost:3000 in development when no env var or headers are provided`** — preserves local dev fallback.
27. **`allows localhost when the request itself came from localhost`** — keeps local testing working.
28. **`throws in production instead of silently returning localhost when both env and host are missing`** — fails loud instead of returning broken links.

### Report Store Backends — [`tests/store.test.ts`](./tests/store.test.ts) (3 tests)

29. **`MemoryStore writes and reads back a report, and returns null for unknown IDs`** — verifies dev store round-trip and missing ID handling.
30. **`SupabaseStore writes and reads back a report via the reports table, and returns null for unknown IDs`** — verifies Supabase table/column contract round-trip.
31. **`isPersistentStoreConfigured and createStore select the right backend from env`** — verifies env detection and Node 20 safe Supabase client creation.

## Required Coverage Checklist

- [x] Cost engine: current monthly cost from per-token prices
- [x] Cost engine: downgrade savings respect the quality requirement
- [x] Cost engine: prompt caching savings use real cache pricing
- [x] Cost engine: batch savings apply only to the share that can wait
- [x] Cost engine: levers do not double-count
- [x] LLM output: valid response parses into workload lines
- [x] LLM output: invalid or unrecognized response is rejected cleanly for manual fallback

## What Is Not Covered, and Why

- Live Gemini API calls, Supabase writes, and Resend emails are not run inside unit tests so CI remains fast, deterministic, and secret-free.
- Visual layout and end-to-end browser interactions are verified manually against `localhost:3000` and the deployed Vercel URL.
