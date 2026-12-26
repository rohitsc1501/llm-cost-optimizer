# Build Log

## Day 1 — 2026-12-23
**Hours worked:** 0
**Shipped today:** No commits pushed on 23 December. Read the assignment brief, planned the TokenTrim Next.js + TypeScript architecture, and began local project setup late in the evening.
**Learned:** Separating the deterministic cost engine from the single AI intake endpoint keeps cost math testable and prevents hallucinated numbers.
**Stuck on:** Deciding between a standalone Vite SPA and Next.js App Router (Next.js was needed for server-side `/r/[id]` pages and dynamic Open Graph images).
**Tomorrow:** Push initial commits, test locally, and verify the cost engine and AI intake end to end.

## Day 2 — 2026-12-24
**Hours worked:** 3
**Shipped today:**
- `00:09 IST` (`d7708b7`): `chore: initialize React TypeScript project` on `origin/main`.
- `19:31 IST` (`92a1ff7` on `upload-nextjs`): `feat: upload complete Next.js LLM cost optimizer` — complete Next.js 15 app (6-provider pricing catalog, quality tiers, deterministic sequential cost engine, strict nullable AI intake schema with Zod validation and fallback, shareable `/r/[id]` page + ASCII-safe OG image, Supabase schema, Resend email integration, rate limiting, and 21 unit tests).
- Fixed React hydration mismatch caused by random initial line IDs, fixed unlayered `.card` CSS overriding the teal Annual Savings card, fixed number input snapping while typing, and switched default downgrade recommendation to same-provider swaps.
**Learned:** Testing the running server locally caught three real issues unit tests missed: `next/og` external font/emoji fetches failing offline, unlayered Tailwind `.card` specificity, and `Math.random()` SSR hydration mismatches.
**Stuck on:** `origin/main` still held the initial Vite template commit while the Next.js app lived on the `upload-nextjs` branch; live Gemini API key not yet configured in `.env.local`.
**Tomorrow:** Merge `upload-nextjs` into `main`, confirm CI passes on `main`, and add the remaining submission docs.

## Day 3 — 2026-12-25
**Hours worked:** 1.5
**Shipped today:**
- Merged `upload-nextjs` into `main` (fast-forward on top of `origin/main` `d7708b7`) and verified `main` passes `lint`, `typecheck`, `test` (21/21), and `build`.
- Confirmed `.github/workflows/ci.yml` triggers on `push` and `pull_request` to `main` and runs lint, type-check, tests, and production build.
- Added `BUILD_LOG.md`, `RETRO.md`, `CUSTOMER_CONVERSATIONS.md` template, and a `Deployed` section in `README.md`.
**Learned:** Keeping `upload-nextjs` fast-forwardable onto `origin/main` avoids history rewrites and keeps CI triggers clean.
**Stuck on:** Still need to complete 3 real customer conversations, spot-check live provider prices against official pages, and deploy to Vercel with Supabase/Resend/Gemini env vars.
**Tomorrow:** Conduct real customer calls, update `CUSTOMER_CONVERSATIONS.md`, verify live prices in `PRICING_SOURCES.md` and `src/lib/models.ts`, deploy to Vercel, and capture screenshots/demo video.

## Day 4 — 2026-12-26
**Hours worked:** 1
**Shipped today:** Added `.vercelignore` to exclude the nested Vite folder, linked and deployed `main` to Vercel at https://llm-cost-optimizer-brown.vercel.app/, verified `200 OK`, updated `README.md` with the live URL, and committed the Step 1 description reset fix in `src/components/Calculator.tsx`.
**Learned:** Adding `.vercelignore` keeps unrelated local folders out of CLI uploads, and setting `NEXT_PUBLIC_SITE_URL` is needed so shared `/r/[id]` links and OG cards point to the production domain.
**Stuck on:** Still need to complete 3 real customer conversations, verify live provider prices in `PRICING_SOURCES.md`, and add screenshots + demo video to `README.md`.
**Tomorrow:** Finalize customer conversations, verify live prices, take screenshots + demo video, and submit.
