# Retrospective

## 1. The hardest bug you hit, and how you found it

The hardest bug was a chain of production-only failures that only surfaced once the app left local development and ran on Vercel. Locally, sharing a report appeared to work because `MemoryStore` kept reports in a single Node process and `NEXT_PUBLIC_SITE_URL` fell back to `http://localhost:3000`. In production on Vercel, clicking "Copy link" returned a `localhost` URL, opening `/r/<id>` returned a 404 because serverless instances do not share memory, `/r/<id>/opengraph-image` fell back to the generic site card, and AI intake returned a 404 from Gemini.

I suspected a simple missing environment variable at first. Setting `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` uncovered two deeper bugs: first, `@supabase/supabase-js` threw on Node 20 in tests because its Realtime client expects a global `WebSocket` even though TokenTrim only uses PostgREST and RPCs; second, after adding `GEMINI_API_KEY`, Vercel runtime logs revealed Google had retired `gemini-2.5-flash-lite` for new API keys in favor of `gemini-3.5-flash-lite`.

What finally worked was testing every layer end-to-end against the real deployed URL and Vercel runtime logs: adding a request-header origin resolver (`src/lib/url.ts`), returning a clear 503 instead of a broken link when production lacks Supabase, providing a safe WebSocket fallback in `createStore()`, adding a one-line boot log via `src/instrumentation.ts`, and switching the default intake model to `gemini-3.5-flash-lite`. Once deployed, live probes verified `POST /api/intake`, `POST /api/reports`, `GET /r/<id>`, `GET /r/<id>/opengraph-image`, and real `404` responses for unknown IDs.

## 2. A decision you reversed during the week, and what changed your mind

Mid-week I reversed how the cost engine chooses the headline model downgrade. In the first version, `pickDowngrade()` picked the absolute cheapest eligible model across all six providers. For the default GPT-4o chat workload (`100k` requests/month, `1,500` input tokens, `300` output tokens, `50%` repeated prefix, quality "Good enough is fine"), the engine jumped from OpenAI (`$675/mo`) straight to Groq's Llama 4 Maverick plus Llama 3.1 8B routing (`$36.57/mo`).

Seeing that output on screen immediately exposed why it hurt trust: it promised a 95% drop while showing `$0` in prompt-caching savings despite the user explicitly entering a 50% repeated prefix (because Groq's Llama models had no caching discount). In reality, switching providers requires new contracts, API keys, prompt re-tuning, and eval runs.

I reversed the default by setting `sameProviderRecommendation: true` in `src/lib/engine.ts`. Now the headline recommendation stays on the user's current provider—e.g. `GPT-4o` -> `GPT-5 mini` + `GPT-5 nano` routing + OpenAI prompt caching (`$62.56/mo`, with real caching savings visible)—while cheaper cross-provider options (`Llama 4 Maverick`, `DeepSeek Chat`) remain clearly listed in the top-3 comparison table with their migration trade-offs.

## 3. How your intake prompt evolved

An early version of `INTAKE_SYSTEM_PROMPT` tried to be helpful by baking heuristic defaults into the instructions (for example, defaulting unknown chat inputs to `1500` tokens and unknown prefixes to `30%`, and mapping vague model names loosely). When tested against explicit descriptions like:

> "We use GPT-4o for a customer support chatbot. It handles 50,000 requests monthly. Each request uses 2,000 input tokens and generates 500 output tokens. 40% of the input is repeated system instructions. We need good quality responses and all requests must be answered instantly."

two things went wrong: when `GEMINI_API_KEY` was missing, the form stayed on `defaultLine()` values (`1,500` input, `50%` prefix) without making the disabled state obvious in server logs; and the prompt also mapped `"high-quality summaries"` loosely to `"good"` instead of `"frontier"`.

I rewrote `src/lib/intake.ts` around a strict, nullable JSON contract (`structuredWorkloadSchema` and `INTAKE_RESPONSE_SCHEMA` with `nullable: true` on every field). The prompt now forbids altering explicit numbers or swapping named models, returns `null` for genuinely omitted fields so TypeScript—not the LLM—applies defaults and flags them in `inferred`, and validates models/tasks/qualities through deterministic resolvers (`resolveModelId`, `resolveTaskType`, `resolveQuality`). Against the live `gemini-3.5-flash-lite` endpoint, the prompt above extracted every single field verbatim with `inferred: []`.

## 4. How you used AI coding tools

I used Antigravity (with Claude and Gemini models) heavily throughout the week for scaffolding the Next.js 15 + TypeScript codebase, wiring Tailwind components, writing Vitest unit tests, refactoring the storage layer for Supabase, and debugging deployment issues through Vercel CLI and Supabase MCP.

I did not trust AI tools with customer research or unverified external facts. For `CUSTOMER_CONVERSATIONS.md`, I posted seven questions directly in `r/LLMDevs` and `r/developersIndia` and recorded only verbatim public replies—including contradictions where the same user gave two different retry estimates—without inventing calls or smoothing out disagreements. I also spot-checked official pricing pages rather than blindly trusting stale catalog numbers.

Several concrete AI mistakes had to be caught and fixed manually during testing:
- Putting `.card { @apply bg-white; }` outside `@layer components` in `globals.css`, which overrode `bg-brand` and rendered white text on a white background on the Annual Savings card.
- Using `Math.random()` inside `defaultLine()` during initial React state, causing SSR hydration errors on the first load.
- Using Unicode emoji/arrows (`✂`, `→`) in `next/og`, which triggered external CDN fetches that crashed offline OG image generation.
- Defaulting the live Gemini intake endpoint to `gemini-2.5-flash-lite`, which returned HTTP 404 for new API keys until caught in Vercel runtime logs.

## 5. Self-rating (1 to 10)

- **Discipline:** 7/10 — I started late on the first two days and initially created a stray Vite folder, but shipped steady, real commits across multiple days with green CI and honest build logs.
- **Code quality:** 8/10 — The deterministic cost engine, Zod validation, strict TypeScript types, and 31 passing unit tests are clean and modular, though a few earlier files needed refactoring once real production edge cases hit.
- **Design sense:** 7/10 — The UI is fast, accessible, and readable with a zero-JS lever chart and clear headline cards, though I only caught the white-on-white Annual Savings card after inspecting a live screenshot.
- **Problem-solving:** 8/10 — Tracing the full production stack (hydration, CSS layers, Node 20 WebSocket error in Supabase, Vercel headers, and Gemini 404 logs) turned a broken first deploy into a verified live app.
- **Product thinking:** 8/10 — Switching to same-provider default recommendations, refusing to invent savings under `$50/mo`, and collecting real Reddit developer feedback on retries, cache hit ranges, and reasoning tokens grounded the product in real buyer objections.
