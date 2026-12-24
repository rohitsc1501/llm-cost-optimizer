# Pricing Sources

Every price in [`src/lib/models.ts`](./src/lib/models.ts) is in USD per 1M tokens (standard pay-as-you-go list tier, shortest context band).

> **Important before submitting:** Spot-check each model name and price below directly on the linked official pricing page, update [`src/lib/models.ts`](./src/lib/models.ts) if anything changed, and replace `UNVERIFIED` below with the exact date you checked (`YYYY-MM-DD`).

## OpenAI
Official pricing: https://openai.com/api/pricing/
- `gpt-5` (GPT-5): input $1.25 / output $10.00 per 1M tokens — cached read $0.125 / write $1.25 — batch 50% off — checked UNVERIFIED
- `gpt-5-mini` (GPT-5 mini): input $0.25 / output $2.00 per 1M tokens — cached read $0.025 / write $0.25 — batch 50% off — checked UNVERIFIED
- `gpt-5-nano` (GPT-5 nano): input $0.05 / output $0.40 per 1M tokens — cached read $0.005 / write $0.05 — batch 50% off — checked UNVERIFIED
- `gpt-4.1` (GPT-4.1, legacy): input $2.00 / output $8.00 per 1M tokens — cached read $0.50 / write $2.00 — batch 50% off — checked UNVERIFIED
- `gpt-4o` (GPT-4o, legacy): input $2.50 / output $10.00 per 1M tokens — cached read $1.25 / write $2.50 — batch 50% off — checked UNVERIFIED
- `gpt-4o-mini` (GPT-4o mini, legacy): input $0.15 / output $0.60 per 1M tokens — cached read $0.075 / write $0.15 — batch 50% off — checked UNVERIFIED

## Anthropic
Official pricing: https://docs.anthropic.com/en/docs/about-claude/pricing
- `claude-opus-4-5` (Claude Opus 4.5): input $5.00 / output $25.00 per 1M tokens — Prompt caching: write $6.25 / read $0.50 per 1M tokens — batch 50% off — checked UNVERIFIED
- `claude-sonnet-4-5` (Claude Sonnet 4.5): input $3.00 / output $15.00 per 1M tokens — Prompt caching: write $3.75 / read $0.30 per 1M tokens — batch 50% off — checked UNVERIFIED
- `claude-haiku-4-5` (Claude Haiku 4.5): input $1.00 / output $5.00 per 1M tokens — Prompt caching: write $1.25 / read $0.10 per 1M tokens — batch 50% off — checked UNVERIFIED
- `claude-opus-4-1` (Claude Opus 4.1, legacy): input $15.00 / output $75.00 per 1M tokens — Prompt caching: write $18.75 / read $1.50 per 1M tokens — batch 50% off — checked UNVERIFIED

## Google Gemini
Official pricing: https://ai.google.dev/gemini-api/docs/pricing
- `gemini-3-pro` (Gemini 3 Pro): input $2.00 / output $12.00 per 1M tokens — cached read $0.20 / write $2.00 — batch 50% off — checked UNVERIFIED
- `gemini-2.5-pro` (Gemini 2.5 Pro, legacy): input $1.25 / output $10.00 per 1M tokens — cached read $0.125 / write $1.25 — batch 50% off — checked UNVERIFIED
- `gemini-2.5-flash` (Gemini 2.5 Flash): input $0.30 / output $2.50 per 1M tokens — cached read $0.03 / write $0.30 — batch 50% off — checked UNVERIFIED
- `gemini-2.5-flash-lite` (Gemini 2.5 Flash-Lite): input $0.10 / output $0.40 per 1M tokens — cached read $0.01 / write $0.10 — batch 50% off — checked UNVERIFIED

## Mistral
Official pricing: https://mistral.ai/pricing#api-pricing
- `mistral-large` (Mistral Large): input $2.00 / output $6.00 per 1M tokens — no prompt caching discount modeled — batch 50% off — checked UNVERIFIED
- `mistral-medium-3` (Mistral Medium 3): input $0.40 / output $2.00 per 1M tokens — no prompt caching discount modeled — batch 50% off — checked UNVERIFIED
- `mistral-small-3-2` (Mistral Small 3.2): input $0.10 / output $0.30 per 1M tokens — no prompt caching discount modeled — batch 50% off — checked UNVERIFIED
- `ministral-8b` (Ministral 8B): input $0.10 / output $0.10 per 1M tokens — no prompt caching discount modeled — batch 50% off — checked UNVERIFIED

## DeepSeek
Official pricing: https://api-docs.deepseek.com/quick_start/pricing
- `deepseek-reasoner` (DeepSeek Reasoner): input $0.28 / output $0.42 per 1M tokens — cache hit $0.028 / miss $0.28 — no batch API — checked UNVERIFIED
- `deepseek-chat` (DeepSeek Chat): input $0.28 / output $0.42 per 1M tokens — cache hit $0.028 / miss $0.28 — no batch API — checked UNVERIFIED

## Groq (Open-weight Llama)
Official pricing: https://groq.com/pricing
- `llama-4-maverick` (Llama 4 Maverick): input $0.20 / output $0.60 per 1M tokens — no prompt caching — batch 50% off — checked UNVERIFIED
- `llama-3.3-70b` (Llama 3.3 70B): input $0.59 / output $0.79 per 1M tokens — no prompt caching — batch 50% off — checked UNVERIFIED
- `llama-4-scout` (Llama 4 Scout): input $0.11 / output $0.34 per 1M tokens — no prompt caching — batch 50% off — checked UNVERIFIED
- `llama-3.1-8b` (Llama 3.1 8B): input $0.05 / output $0.08 per 1M tokens — no prompt caching — batch 50% off — checked UNVERIFIED
