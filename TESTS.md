# Automated Tests

## How to Run

```bash
npm test
```

For watch mode during development:

```bash
npm run test:watch
```

Vitest configuration lives in [`vitest.config.ts`](./vitest.config.ts). CI runs all tests on every push and pull request to `main` via [`.github/workflows/ci.yml`](./.github/workflows/ci.yml).

## Test Inventory (12 tests)

### Cost Engine — [`tests/engine.test.ts`](./tests/engine.test.ts) (7 tests)

1. **`computes exact monthly list cost from per-1M-token rates`** — verifies baseline math `(input * inRate + output * outRate) / 1e6 * requests` on `gpt-4o`.
2. **`never double-counts levers: current - optimised == sum of individual levers`** — asserts the core accounting invariant (`currentMonthly - optimisedMonthly === downgrade + routing + caching + batch`) and verifies stage costs are monotonically non-increasing across all 4 levers.
3. **`respects 'must stay frontier' quality requirement when picking a downgrade`** — confirms `pickDowngrade()` never selects a legacy model and strictly lowers cost relative to `claude-opus-4-1` while staying within tier 1 for `agentic`.
4. **`applies caching using provider cache read/write rates and never exceeds base cost`** — verifies Anthropic 5-minute cache write/read math reduces cost on repeated prefixes, and models without caching (`mistral-large`) return exact base cost.
5. **`applies batch pricing only to deferrable traffic and respects models without a batch API`** — verifies models without batch support (`deepseek-chat`) report `$0` batch savings, while models with a 50% batch discount (`gpt-5`) halve cost when `cachedPrefixPct: 0` and `batchablePct: 100`.
6. **`classifies reports as efficient (<$50/mo) and big (>$1,000/mo) with flat 20% Meterline discount`** — checks verdict thresholds and confirms Meterline's 20% committed-capacity discount is calculated on the optimised monthly spend.
7. **`does not route classification workloads since downgrade already covers small models`** — verifies `routing` is `null` and routing savings are `$0` for `classification`.

### LLM Intake Validation — [`tests/intake.test.ts`](./tests/intake.test.ts) (5 tests)

8. **`parses valid structured JSON and strips duplicate inferred entries`** — verifies valid payloads map to `IntakeLine[]`, preserve `notes`, and deduplicate the `inferred` field list.
9. **`handles JSON wrapped in markdown code fences`** — confirms ```` ```json ... ``` ```` wrappers emitted by LLMs are stripped cleanly before `JSON.parse`.
10. **`rejects non-JSON text cleanly without throwing`** — verifies conversational prose returns `{ ok: false, error }` matching `/valid JSON/i`.
11. **`rejects unknown modelId values that are not in the catalog`** — confirms hallucinated model IDs (e.g. `gpt-99-imaginary`) fail Zod validation with a clear field error.
12. **`rejects out-of-range percentages and empty lines array`** — verifies `cachedPrefixPct: 150` and `lines: []` are rejected before reaching the form or cost engine.
