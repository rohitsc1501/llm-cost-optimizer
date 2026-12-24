# Landing Copy

## Hero Headline (8 words)

**You're probably overpaying for your LLM API**

## Hero Subheadline (24 words)

Describe your workload. In seconds, see which cheaper models meet your quality bar, the caching and batch discounts you're missing, and what it adds up to per year.

## Primary CTA Copy

- Above the intake box: **Fill the form for me**
- Main action button: **Show my savings**
- High-savings verdict CTA (`> $1,000/mo`): **Book a 20-minute savings call with Meterline**
- Moderate-savings verdict CTA: **Email me this report**
- Already-efficient verdict CTA (`< $50/mo`): **Tell me when prices drop for my stack**

## Social Proof Block *(mocked — labeled as mocked)*

> **Note:** The quotes and numbers below are **mocked placeholder copy** for layout review. Replace with real user quotes and verified numbers after launch.

- *"We realized 60% of our support bot tokens were the exact same system prompt. Turning on caching cut that bill in half the same afternoon."* — **Mocked quote: Engineering Lead, B2B SaaS (Series A)**
- *"Thought we needed Opus for ticket tagging. Seeing the tier comparison next to Haiku saved us hours of guessing."* — **Mocked quote: Founding Engineer, Developer Tools Startup**
- *"Didn't expect it to tell us our setup was already efficient—refreshing to see a calculator that doesn't invent fake savings."* — **Mocked quote: CTO, Seed-stage AI App**

## FAQ

### 1. Is my data stored?
Only if you choose to save or share your report. Calculating savings happens locally in your browser and persists in `localStorage` so you don't lose progress on refresh. When you click **Share** or request an email report, we store the workload parameters (models, token counts, task type, and calculated savings). Your email and company name are **never** shown on the public `/r/[id]` share page.

### 2. How accurate is this?
Estimates use each provider's published pay-as-you-go list prices per 1M tokens (documented in `PRICING_SOURCES.md`). Real bills vary slightly with cache hit rates, long-context pricing tiers, and retry traffic. To stay conservative, we apply levers sequentially without double-counting, we do not stack caching and batch discounts on the same request, and we state every assumption transparently under **How we calculated this**.

### 3. Why do I need an AI box—can't I just use the form?
Yes. The plain-English box is completely optional and exists only because estimating token counts is the hardest part of getting started. Every value the AI infers is highlighted in amber for you to review and edit before any cost is calculated. If the AI is turned off, rate-limited, or times out, the manual form works identically.

### 4. Does it invent savings if my stack is already cheap?
No. If realistic savings are under `$50/month`, we tell you plainly that your setup is already efficient and offer a "tell me when prices drop for my stack" alert instead of pushing unnecessary migrations.

### 5. What is Meterline's 20% committed-capacity discount?
Meterline is a fictional company created for this assignment that offers committed-use LLM capacity at a discount plus a routing gateway. For transparency, we model Meterline's discount as a flat 20% off list price and always display it *separately* from your optimised self-serve total.
