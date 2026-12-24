# Architecture

## System Diagram

```mermaid
flowchart TD
    User[Visitor Browser] -->|Manual input or localStorage| Calc[Calculator Client Component]
    User -->|Plain-English description| IntakeAPI["POST /api/intake"]

    subgraph Server["Next.js App Router (Server)"]
        IntakeAPI --> RL1[Per-IP Rate Limit]
        RL1 --> LLMGuard["Spend Cap & Timeout Guard (<= $5/day)"]
        LLMGuard --> Gemini["Gemini API (JSON responseSchema)"]
        Gemini --> ZodIntake["Zod parseIntakeOutput()"]

        ReportAPI["POST /api/reports"] --> RL2[Per-IP Rate Limit]
        RL2 --> Engine["Deterministic Cost Engine"]

        LeadAPI["POST /api/leads"] --> Honeypot[Honeypot + Per-IP Rate Limit]
        Honeypot --> Resend["Resend Email API"]

        PublicPage["GET /r/[id]"] --> Store
        OGImage["GET /r/[id]/opengraph-image"] --> Store

        LLMGuard -.->|read/add usd| Store[(Supabase / MemoryStore)]
        RL1 -.->|hit key| Store
        RL2 -.->|hit key| Store
        Honeypot -.->|hit key| Store
        ReportAPI -->|saveReport| Store
        LeadAPI -->|getReport / saveLead| Store
    end

    Calc -->|review inferred fields| Calc
    Calc -->|instant deterministic math| Engine
    Calc -->|Share / Save| ReportAPI
    Calc -->|Email / Book call| LeadAPI
```

## Data Flow: Plain-English Input to Final Report

1. **Optional AI intake:** The user writes a plain-English workload description and clicks *Fill the form for me*. `POST /api/intake` checks content length, per-IP rate limits, the `AI_INTAKE` kill switch, and today's `llm_spend` counter before calling Gemini.
2. **Schema validation & human review:** The response is stripped of optional markdown fences and validated with `intakeOutputSchema` in `src/lib/intake.ts`. If the call fails, times out, hits the cap, or returns invalid JSON, the API returns `{ ok: false, error }` and the UI falls back to the manual form. Valid fields marked `inferred` are highlighted in amber so the user reviews and edits them *before* any cost is calculated.
3. **Deterministic calculation:** On clicking *Show my savings*, `calculateReport()` in `src/lib/engine.ts` runs locally using the exact same pricing catalog (`src/lib/models.ts`) and tier map (`src/lib/tiers.ts`). Form state persists in `localStorage`.
4. **Server-verified persistence & sharing:** When the user clicks *Copy link*, *Post on X*, *LinkedIn*, or submits the email form, `POST /api/reports` validates the workload with Zod, **recomputes the report on the server** (never trusting client totals), and stores `{ id, lines, result }` in Supabase.
5. **Lead capture & email:** `POST /api/leads` checks a hidden honeypot field, validates the report ID exists, stores the lead in `leads` (kept completely separate from public report reads), and sends a transactional link via Resend.
6. **Public report & OG card:** `/r/[id]` renders models, volumes, and savings without email or company fields. `/r/[id]/opengraph-image` generates a dynamic 1200×630 PNG showing the annual savings figure for rich previews on X, LinkedIn, and Slack.

## Why This Stack

- **Next.js 15 (App Router) + TypeScript:** Keeps UI, server API routes, dynamic SSR metadata, and `next/og` image generation in one typed codebase with zero extra backend to deploy.
- **Zod:** One schema drives the manual form, API body validation, and LLM output validation.
- **Tailwind CSS:** Fast, accessible UI with no prebuilt dashboard templates and minimal CSS payload.
- **Supabase (Postgres):** Free tier, simple SQL schema, atomic `add_llm_spend` RPC, and Row Level Security enabled by default.
- **Resend:** Clean REST API (no heavy SDK dependency) for transactional report emails.
- **Vitest:** Fast TypeScript unit tests with zero boilerplate.

## Keeping LLM Cost and Latency Bounded

| Axis | Control | Implementation |
| --- | --- | --- |
| Input size | Max 1,500 chars | Enforced in UI, Zod schema, and `content-length` check before parsing. |
| Output size | `maxOutputTokens: 1500` | Passed to Gemini `generationConfig`. |
| Latency | 10s hard timeout | `AbortController` cancels stalled upstream calls and returns a fallback message. |
| Abuse | Sliding-window IP limits | 5 req/min and 30 req/day per salted SHA-256 IP hash (`src/lib/server/ratelimit.ts`). |
| Spend | Hard daily cap (≤ $5/day) | `llm_spend` checked *before* every call; fails closed if DB read errors. On timeouts, worst-case estimated cost is recorded. |
| Kill switch | `AI_INTAKE=off` | Instantly disables AI calls without redeploying code. |

## What I Would Change for 10,000 Reports / Day

1. **Move rate limiting to Redis / Upstash:** Current Postgres `rate_events` inserts + count queries work well at low volume, but 10k reports/day plus abuse bursts should use atomic sliding windows in Redis with automatic TTL expiry.
2. **Cache OG images at the CDN edge:** Render `/r/[id]/opengraph-image` with immutable cache headers (`Cache-Control: public, max-age=31536000, immutable`) keyed by report ID + pricing version so social crawlers never re-render the same card.
3. **Add a pricing snapshot version to reports:** Store `pricing_version` on every report so old shared links remain reproducible and background jobs can detect which saved reports changed when a provider updates prices (price-change alerts).
4. **Queue emails asynchronously:** Move Resend calls off the request path into a lightweight queue (e.g., QStash or a Supabase cron worker) with retries and dead-letter handling.
5. **Pre-filter / cache identical intake descriptions:** Hash normalized descriptions to cache repeated example or viral-tweet prompts, further lowering LLM spend and latency.
