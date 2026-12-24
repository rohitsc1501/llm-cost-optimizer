# Model Quality Tiers

This file mirrors [`src/lib/tiers.ts`](./src/lib/tiers.ts). Every model receives a base tier (`1` Frontier, `2` Strong, `3` Basic), then task-specific overrides where public evaluations or provider guidance indicate a meaningful shift.

## Reference Sources

- Chatbot Arena / LMArena leaderboard (general chat & instruction following): https://lmarena.ai/
- SWE-bench Verified (code generation / software engineering): https://www.swebench.com/
- LiveBench (contamination-free reasoning, coding, and instruction benchmarks): https://livebench.ai/
- OpenAI model docs: https://platform.openai.com/docs/models
- Anthropic Claude model overview: https://docs.anthropic.com/en/docs/about-claude/models
- Google Gemini model docs: https://ai.google.dev/gemini-api/docs/models
- Mistral model docs: https://docs.mistral.ai/getting-started/models/models_overview/
- DeepSeek API docs: https://api-docs.deepseek.com/
- Groq supported models: https://console.groq.com/docs/models

## Base Tiers (Chat / RAG Baseline)

| Tier | Label | Models |
| --- | --- | --- |
| 1 | Frontier | `gpt-5`, `claude-opus-4-5`, `claude-sonnet-4-5`, `gemini-3-pro`, `gemini-2.5-pro`, `claude-opus-4-1` |
| 2 | Strong | `gpt-4.1`, `gpt-4o`, `gpt-5-mini`, `claude-haiku-4-5`, `gemini-2.5-flash`, `deepseek-reasoner`, `deepseek-chat`, `mistral-large`, `mistral-medium-3`, `llama-4-maverick`, `llama-3.3-70b` |
| 3 | Basic | `gpt-5-nano`, `gpt-4o-mini`, `gemini-2.5-flash-lite`, `mistral-small-3-2`, `ministral-8b`, `llama-4-scout`, `llama-3.1-8b` |

## Task-Specific Overrides

### Classification / Extraction (`classification`)
Structured, bounded outputs let mid-tier models match frontier accuracy at a fraction of the cost, and small models reach "Strong":
- **Promoted to Tier 1:** `gpt-4.1`, `gpt-4o`, `gpt-5-mini`, `claude-haiku-4-5`, `gemini-2.5-flash`, `deepseek-chat`, `deepseek-reasoner`, `mistral-medium-3`, `mistral-large`, `llama-4-maverick`, `llama-3.3-70b`
- **Promoted to Tier 2:** `gpt-5-nano`, `gpt-4o-mini`, `gemini-2.5-flash-lite`, `mistral-small-3-2`, `llama-4-scout`

### Summarisation (`summarisation`)
- **Promoted to Tier 1:** `gpt-5-mini`, `claude-haiku-4-5`, `gemini-2.5-flash`, `deepseek-chat`
- **Promoted to Tier 2:** `gpt-5-nano`, `gemini-2.5-flash-lite`, `gpt-4o-mini`, `mistral-small-3-2`

### Code Generation (`code`)
- **Promoted to Tier 1:** `claude-haiku-4-5` (strong coding benchmark performance relative to cost)
- **Adjusted to Tier 2:** `mistral-medium-3`
- **Demoted to Tier 3:** `gemini-2.5-flash-lite`, `llama-3.3-70b`, `llama-4-maverick` (weaker on multi-file/complex code generation than frontier/mid coding models)

### Agentic / Multi-step (`agentic`)
Tool-use reliability and multi-step planning separate frontier models from cheaper alternatives:
- **Demoted to Tier 2:** `gemini-2.5-pro`, `gpt-4.1`
- **Demoted to Tier 3:** `gpt-4o`, `deepseek-chat`, `mistral-large`, `mistral-medium-3`, `llama-4-maverick`, `llama-3.3-70b`

## Where Judgment Was Used

- **Conservatism on agentic tasks:** We intentionally downgraded older or lower-cost general models on `agentic` because a single failed tool call or loop costs far more in retries and user trust than the per-token savings.
- **No silent legacy upgrades:** Models marked `legacy: true` in `src/lib/models.ts` remain selectable as a user's *current* stack but are excluded from recommendations so teams aren't told to migrate *onto* an older generation.
- **Pricing vs. benchmark updates:** Because both prices and leaderboards move monthly, treat tier placements as a defensible starting heuristic—verify critical downgrades on your own eval set before switching production traffic.
