# Unit Economics

All figures below are explicit planning assumptions for Meterline (fictional company) to test whether TokenTrim is a viable self-serve acquisition engine.

## Value of a Converted Customer

Meterline sells committed-use LLM API capacity at a **20% discount off list price** and runs a routing gateway. Assume a typical converted team:

- **Monthly API spend (post-optimization):** `$8,000/mo` (`$96,000/yr`).
- **Meterline gross margin on committed capacity + gateway fee:** **15%** (e.g., reselling capacity at a spread plus a routing SLA).
- **Gross profit per customer:** `$96,000 × 15% = $14,400/yr` (`$1,200/mo`).
- **Average contract length / retention:** **24 months** (low churn once integrated into production API traffic).
- **Implied LTV (gross profit):** `$14,400 × 2 = $28,800`.
- **Target max CAC (3:1 LTV:CAC):** **`$9,600`** per paying customer (in practice, keep paid CAC far lower—under `$2,500`).

*(If we measure top-line ARR rather than gross profit, one `$8,000/mo` customer = `$96,000` ARR; net of pass-through token costs at 15% margin, each customer delivers `$14,400/yr` in gross margin.)*

## Customer Acquisition Cost by Channel

| Channel | Upfront Cost (Month 1) | Assumed Conversions | Implied CAC |
| --- | --- | --- | --- |
| Show HN + X tear-down | `$0` cash + ~6 hrs founder time (`~$600` opp. cost) | 1–2 customers | **`$300–$600`** |
| Niche dev newsletters (free feature) | `$0` cash + ~3 hrs outreach (`~$300`) | 1 customer | **`~$300`** |
| Warm founder DMs / audits | `$0` cash + ~8 hrs (`~$800`) | 1–2 customers | **`$400–$800`** |
| Viral `/r/[id]` share loop | `$0` marginal | Compounding bonus | **`~$0`** |
| Future: Paid search (when scaling) | `$500/mo` test budget, ~`$8` CPC, 2% lead-to-close | ~0.5–1/mo | **`~$4,000+`** |

Operating infrastructure for TokenTrim itself (Vercel free/hobby, Supabase free tier, Resend free tier, Gemini Flash-Lite capped at `≤ $1/day`) costs **`< $30/month`** at early volume.

## Conversion Funnel Needed to Break Even

At `$30/month` tool hosting + `$1,700` founder time (`~$1,730` total):
- Even **1 paying customer every 8 months** covers the `$14,400/yr` gross margin hurdle? Actually: **1 paying customer** returns `$14,400/yr` in gross profit—more than **8×** the Month-1 cost.

Target healthy funnel for organic traffic:
- **1,000 completed reports**
- → **15% email capture** = **150 saved reports**
- → **10% of saved reports book a call** (weighted toward `> $1,000/mo` savings verdicts) = **15 calls booked**
- → **20% call-to-close** = **3 paying customers**

Those 3 customers generate:
- **`$288,000` gross ARR** (`$43,200/yr` gross profit) from ~1,000 reports.
- Effective **gross profit per completed report** = **`$43.20`**.

Even if conversion were **3× worse** (1 customer per 1,000 reports), the tool still yields **`$14.40` gross profit per report** against `~$0.03` hosting + AI cost per report.

## What Would Have to Be True for $1M ARR in 18 Months

Assuming average customer size stays at **`$8,000/mo` (`$96,000/yr` ARR)**:

1. **Customers needed:** `$1,000,000 / $96,000 ≈ 11 paying customers` (or ~21 customers at `$4,000/mo` average spend).
2. **At the target funnel (0.3% report → close):** `11 / 0.003 ≈ 3,700 completed reports` over 18 months — just **~205 reports/month**.
3. **Key assumptions that must hold:**
   - At least **20–25%** of completed reports come from teams spending `> $5k/mo` (small hobby projects won't buy committed capacity).
   - Meterline's **20% discount + zero-migration gateway** must stay credible against direct OpenAI/Anthropic volume tiers.
   - Public `/r/[id]` share cards drive a **k-factor ≥ 0.2** so each launch spike compounds.
   - Sales follow-up happens within **24 hours** while the invoice pain is still fresh.
