# Retrospective

## What went well

- **Deterministic cost engine separated from AI:** Keeping all pricing math, lever ordering (`downgrade -> routing -> caching -> batch`), and quality-tier filtering in pure TypeScript (`src/lib/engine.ts`) made the core logic fast, predictable, and easy to verify with 11 unit tests (including the exact `$675/mo` GPT-4o baseline and no-double-counting invariant).
- **Strict intake validation and fallback:** Restricting the LLM strictly to plain-English extraction (`src/lib/intake.ts`) with Zod validation, a daily spend cap, and a manual-form fallback meant the app remained fully usable even with AI disabled.
- **Catching real bugs through local runtime checks:** Running the built server and testing routes directly caught bugs that static checks did not—most notably `next/og` attempting external CDN font/emoji fetches on `/r/[id]/opengraph-image`, an unlayered `.card` rule hiding white text on the Annual Savings card, and a `Math.random()` SSR hydration mismatch on the initial workload row.

## What went badly

- **Two different app scaffolds in the same workspace:** Initializing a Vite + React template first (`llm-cost-optimizer/` and `d7708b7` on `origin/main`) before moving to Next.js created branch divergence (`upload-nextjs` vs `main`), confusion over `localhost:5173` vs `localhost:3000`, and a `tsconfig.json` build failure until the nested Vite folder was excluded.
- **Over-eager cross-provider downgrade in the first pass:** Recommending a jump from OpenAI (`GPT-4o`) straight to Groq (`Llama 4 Maverick`) produced an unrealistically low `$36.57/mo` headline and showed `$0` prompt-caching savings even when the user entered a 50% repeated prefix. Reversing that to default to same-provider swaps (`GPT-4o` -> `GPT-5 mini` + `GPT-5 nano` routing + OpenAI caching) made the output far more credible while keeping cross-provider alternatives in the comparison table.
- **Early intake prompt substituting defaults silently:** The first prompt version baked heuristic defaults into the instructions rather than returning `null` for missing fields. Rewriting it to a strict nullable JSON schema (`structuredWorkloadSchema`) with exact model/task/quality resolvers prevented explicit user values from being altered.
- **Late start on non-code deliverables:** Focusing on code first compressed the remaining calendar days for live deployment, price verification, and conducting 3 real customer interviews.

## What I would do differently

- **Pick one framework and push to `main` on Day 1:** Starting directly with Next.js App Router on `main` would have eliminated the Vite subfolder, branch merge cleanup, and wasted debugging time.
- **Start customer outreach on Day 1 alongside setup:** Scheduling 3 real 10–15 minute calls takes calendar time; starting outreach immediately would allow interview feedback to shape the UI earlier.
- **Test in a real browser immediately after every milestone:** Checking rendered styles, number input editing (`draft` state), and OG image generation earlier would have caught UX issues sooner.

## How I used AI coding tools

*(Fill in your own honest summary before submitting: which tools you used, what you used them for, what you did not trust them with—such as live provider pricing verification and real customer interviews—and one specific mistake you caught.)*

## Self-rating (1–10)

*(Fill in your own honest ratings and one sentence of reasoning each before submitting.)*

- **Discipline:** `<n>/10` — `<one sentence>`
- **Code quality:** `<n>/10` — `<one sentence>`
- **Design sense:** `<n>/10` — `<one sentence>`
- **Problem-solving:** `<n>/10` — `<one sentence>`
- **Product thinking:** `<n>/10` — `<one sentence>`
