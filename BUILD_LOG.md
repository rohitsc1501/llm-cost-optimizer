# Build Log

## Day 1 — 2026-12-22
**Hours worked:** 0
**Shipped today:** Nothing shipped. Took the day off / did not start coding yet after receiving the brief.
**Learned:** N/A (no work done today).
**Stuck on:** Nothing yet.
**Tomorrow:** Read the assignment brief thoroughly and plan the architecture.

## Day 2 — 2026-12-23
**Hours worked:** 0
**Shipped today:** No commits pushed on 23 December. Read the assignment brief end to end, planned the TokenTrim Next.js + TypeScript architecture, and began local setup late in the evening.
**Learned:** Separating the deterministic cost engine from the single AI intake endpoint keeps cost math testable and prevents hallucinated numbers.
**Stuck on:** Deciding between a standalone Vite SPA and Next.js App Router (Next.js was needed for server-side `/r/[id]` pages and dynamic Open Graph images).
**Tomorrow:** Push initial commits, test locally, and verify the cost engine and AI intake end to end.

## Day 3 — 2026-12-24
**Hours worked:** 3
**Shipped today:**
- `00:09 IST` (`d7708b7`): `chore: initialize React TypeScript project` on `origin/main`.
- `19:31 IST` (`92a1ff7` on `upload-nextjs`): `feat: upload complete Next.js LLM cost optimizer` — complete Next.js 15 app (6-provider pricing catalog, quality tiers, deterministic sequential cost engine, strict nullable AI intake schema with Zod validation and fallback, shareable `/r/[id]` page + ASCII-safe OG image, Supabase schema, Resend email integration, rate limiting, and 21 unit tests).
- Fixed React hydration mismatch caused by random initial line IDs, fixed unlayered `.card` CSS overriding the teal Annual Savings card, fixed number input snapping while typing, and switched default downgrade recommendation to same-provider swaps.
**Learned:** Testing the running server locally caught three real issues unit tests missed: `next/og` external font/emoji fetches failing offline, unlayered Tailwind `.card` specificity, and `Math.random()` SSR hydration mismatches.
**Stuck on:** `origin/main` still held the initial Vite template commit while the Next.js app lived on the `upload-nextjs` branch; live Gemini API key not yet configured in `.env.local`.
**Tomorrow:** Merge `upload-nextjs` into `main`, confirm CI passes on `main`, and add the remaining submission docs.

## Day 4 — 2026-12-25
**Hours worked:** 1.5
**Shipped today:**
- Merged `upload-nextjs` into `main` (fast-forward on top of `origin/main` `d7708b7`) and verified `main` passes `lint`, `typecheck`, `test` (21/21), and `build`.
- Confirmed `.github/workflows/ci.yml` triggers on `push` and `pull_request` to `main` and runs lint, type-check, tests, and production build.
- Added `BUILD_LOG.md`, `RETRO.md`, `CUSTOMER_CONVERSATIONS.md` template, and a `Deployed` section in `README.md`.
**Learned:** Keeping `upload-nextjs` fast-forwardable onto `origin/main` avoids history rewrites and keeps CI triggers clean.
**Stuck on:** Still need to complete customer research, spot-check live provider prices against official pages, and deploy to Vercel with Supabase/Resend/Gemini env vars.
**Tomorrow:** Deploy to Vercel, wire Supabase and Gemini, gather real developer feedback, and finish documentation.

## Day 5 — 2026-12-26
**Hours worked:** 3.5
**Shipped today:**
- Added `.vercelignore` to exclude the nested Vite folder, linked and deployed `main` to Vercel at https://llm-cost-optimizer-brown.vercel.app/.
- Created the `tokentrim` Supabase project (`ap-south-1`) and applied `supabase/schema.sql` (`reports`, `leads`, `rate_events`, `llm_spend`, and `add_llm_spend` RPC with RLS enabled).
- Fixed four production bugs (`57b3be9`, `c9d47d2`): request-header share URL resolution (`src/lib/url.ts`), fail-closed production persistence check + Node 20 WebSocket fix (`src/lib/store-impl.ts`), dynamic OG image showing monthly spend, monthly saving, and biggest lever, AI intake boot logging (`src/instrumentation.ts`), and upgrading the default intake model to `gemini-3.5-flash-lite` after Vercel logs revealed `gemini-2.5-flash-lite` returned 404 on new keys.
- Added 10 new unit tests (`tests/url.test.ts` and `tests/store.test.ts`, bringing total to 31 passing tests) and verified live production endpoints (`POST /api/intake`, `POST /api/reports`, `GET /r/<id>`, `GET /r/<id>/opengraph-image`, and real `404` on unknown IDs).
- Posted seven questions in `r/LLMDevs` and `r/developersIndia` and documented verbatim replies in `CUSTOMER_CONVERSATIONS.md` (`389e682`).
- Spot-checked official provider pricing pages (`PRICING_SOURCES.md`, `PRICES_CHECKED_ON = "2026-12-26"`) and completed all five sections of `RETRO.md`.
**Learned:** Live end-to-end probes against the deployed Vercel URL and runtime logs caught three issues local dev masked: `localhost` share URLs, Node 20 WebSocket initialization in `@supabase/supabase-js`, and Google retiring `gemini-2.5-flash-lite` for new API keys.
**Stuck on:** Still need to capture 3+ screenshots and a short demo video for `README.md`, and run a final Lighthouse mobile check.
**Tomorrow:** Add screenshots and demo video to `README.md`, update Day 6 hours after final checks, verify green CI, and submit the Google Form.

## Day 6 — 2026-12-27
**Hours worked:** 1.5
**Shipped today:** Small final-day pass (no commits pushed yet on 27 December). Cleaned up the runtime model-list line in `PROMPTS.md`, filled in this Day 6 build log entry, started recording the screen demo of the deployed app for `README.md`, and reviewed the repo ahead of submitting on Internshala.
**Learned:** Doing a final read-through of the root Markdown files before submission catches leftover placeholder lines (such as the model-list note in `PROMPTS.md` and the demo video link in `README.md`) before a reviewer opens the repo.
**Stuck on:** Finishing the screen demo recording so the video link can be added to `README.md`.
**Tomorrow:** Assignment submitted before the 11:59 PM IST deadline.
