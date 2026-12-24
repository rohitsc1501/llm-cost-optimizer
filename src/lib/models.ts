/**
 * Model price catalog — the single source of truth for every price the engine uses.
 *
 * All prices are USD per 1M tokens at list (pay-as-you-go, standard tier,
 * shortest context band). Every entry must have a matching line in
 * PRICING_SOURCES.md with the official URL and the date it was checked.
 *
 * ⚠️ BEFORE SUBMITTING: open each provider's official pricing page and update
 * names/prices here, then set PRICES_CHECKED_ON. Prices change often.
 */

export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";
export type ModelSize = "flagship" | "mid" | "small";

export interface ModelPrice {
  id: string;
  provider: ProviderId;
  name: string;
  size: ModelSize;
  /** USD per 1M input tokens */
  input: number;
  /** USD per 1M output tokens */
  output: number;
  /** USD per 1M cached input tokens read; null = provider has no prompt caching for this model */
  cacheRead: number | null;
  /** USD per 1M tokens written to cache (often a premium over input); null = no caching */
  cacheWrite: number | null;
  /** Fraction off list price for the provider's async batch API (0.5 = 50% off). 0 = no batch API. */
  batchDiscount: number;
  /** Older model still widely used — selectable as "current", never recommended. */
  legacy?: boolean;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  pricingUrl: string;
}

export const PRICES_CHECKED_ON = "UNVERIFIED — update before launch";

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  openai: { id: "openai", name: "OpenAI", pricingUrl: "https://openai.com/api/pricing/" },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    pricingUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
  },
  google: { id: "google", name: "Google Gemini", pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing" },
  mistral: { id: "mistral", name: "Mistral", pricingUrl: "https://mistral.ai/pricing#api-pricing" },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  groq: { id: "groq", name: "Groq (open-weight Llama)", pricingUrl: "https://groq.com/pricing" },
};

export const MODELS: readonly ModelPrice[] = [
  // ── OpenAI ── cache writes cost the same as normal input (automatic caching)
  { id: "gpt-5", provider: "openai", name: "GPT-5", size: "flagship", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25, batchDiscount: 0.5 },
  { id: "gpt-5-mini", provider: "openai", name: "GPT-5 mini", size: "mid", input: 0.25, output: 2, cacheRead: 0.025, cacheWrite: 0.25, batchDiscount: 0.5 },
  { id: "gpt-5-nano", provider: "openai", name: "GPT-5 nano", size: "small", input: 0.05, output: 0.4, cacheRead: 0.005, cacheWrite: 0.05, batchDiscount: 0.5 },
  { id: "gpt-4.1", provider: "openai", name: "GPT-4.1", size: "flagship", input: 2, output: 8, cacheRead: 0.5, cacheWrite: 2, batchDiscount: 0.5, legacy: true },
  { id: "gpt-4o", provider: "openai", name: "GPT-4o", size: "flagship", input: 2.5, output: 10, cacheRead: 1.25, cacheWrite: 2.5, batchDiscount: 0.5, legacy: true },
  { id: "gpt-4o-mini", provider: "openai", name: "GPT-4o mini", size: "small", input: 0.15, output: 0.6, cacheRead: 0.075, cacheWrite: 0.15, batchDiscount: 0.5, legacy: true },

  // ── Anthropic ── 5-minute cache write = 1.25× input, cache read = 0.1× input
  { id: "claude-opus-4-5", provider: "anthropic", name: "Claude Opus 4.5", size: "flagship", input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25, batchDiscount: 0.5 },
  { id: "claude-sonnet-4-5", provider: "anthropic", name: "Claude Sonnet 4.5", size: "mid", input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75, batchDiscount: 0.5 },
  { id: "claude-haiku-4-5", provider: "anthropic", name: "Claude Haiku 4.5", size: "small", input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25, batchDiscount: 0.5 },
  { id: "claude-opus-4-1", provider: "anthropic", name: "Claude Opus 4.1", size: "flagship", input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75, batchDiscount: 0.5, legacy: true },

  // ── Google ── implicit caching: no write surcharge (storage fees for explicit caches ignored)
  { id: "gemini-3-pro", provider: "google", name: "Gemini 3 Pro", size: "flagship", input: 2, output: 12, cacheRead: 0.2, cacheWrite: 2, batchDiscount: 0.5 },
  { id: "gemini-2.5-pro", provider: "google", name: "Gemini 2.5 Pro", size: "flagship", input: 1.25, output: 10, cacheRead: 0.125, cacheWrite: 1.25, batchDiscount: 0.5, legacy: true },
  { id: "gemini-2.5-flash", provider: "google", name: "Gemini 2.5 Flash", size: "mid", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: 0.3, batchDiscount: 0.5 },
  { id: "gemini-2.5-flash-lite", provider: "google", name: "Gemini 2.5 Flash-Lite", size: "small", input: 0.1, output: 0.4, cacheRead: 0.01, cacheWrite: 0.1, batchDiscount: 0.5 },

  // ── Mistral ── no prompt-caching discount on the public price list
  { id: "mistral-large", provider: "mistral", name: "Mistral Large", size: "flagship", input: 2, output: 6, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "mistral-medium-3", provider: "mistral", name: "Mistral Medium 3", size: "mid", input: 0.4, output: 2, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "mistral-small-3-2", provider: "mistral", name: "Mistral Small 3.2", size: "small", input: 0.1, output: 0.3, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "ministral-8b", provider: "mistral", name: "Ministral 8B", size: "small", input: 0.1, output: 0.1, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },

  // ── DeepSeek ── automatic context caching ("cache hit" price); no batch API.
  // DeepSeek publishes only two API models at one price, so "mid" and "small" collapse.
  { id: "deepseek-reasoner", provider: "deepseek", name: "DeepSeek Reasoner", size: "flagship", input: 0.28, output: 0.42, cacheRead: 0.028, cacheWrite: 0.28, batchDiscount: 0 },
  { id: "deepseek-chat", provider: "deepseek", name: "DeepSeek Chat", size: "mid", input: 0.28, output: 0.42, cacheRead: 0.028, cacheWrite: 0.28, batchDiscount: 0 },

  // ── Groq (open-weight Llama) ── batch API 50% off; no prompt caching on these models
  { id: "llama-4-maverick", provider: "groq", name: "Llama 4 Maverick (Groq)", size: "flagship", input: 0.2, output: 0.6, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "llama-3.3-70b", provider: "groq", name: "Llama 3.3 70B (Groq)", size: "mid", input: 0.59, output: 0.79, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "llama-4-scout", provider: "groq", name: "Llama 4 Scout (Groq)", size: "mid", input: 0.11, output: 0.34, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
  { id: "llama-3.1-8b", provider: "groq", name: "Llama 3.1 8B (Groq)", size: "small", input: 0.05, output: 0.08, cacheRead: null, cacheWrite: null, batchDiscount: 0.5 },
] as const;

export const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

const byId = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelPrice {
  const m = byId.get(id);
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}

export function findModel(id: string): ModelPrice | undefined {
  return byId.get(id);
}
