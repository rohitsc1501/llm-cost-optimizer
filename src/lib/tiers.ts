/**
 * Quality tiers per task type. 1 = frontier, 2 = strong ("good enough"), 3 = basic.
 * Rationale and a source for every placement live in MODEL_TIERS.md.
 *
 * Approach: each model has a general tier (from broad leaderboards), then
 * task-specific overrides where public benchmarks show a model is clearly
 * stronger or weaker on that task than its general tier suggests.
 */
import type { TaskType, QualityRequirement } from "./schema";

export type Tier = 1 | 2 | 3;

/** General-purpose tier (chat / RAG baseline). */
const BASE_TIER: Record<string, Tier> = {
  "gpt-5": 1,
  "claude-opus-4-5": 1,
  "claude-sonnet-4-5": 1,
  "gemini-3-pro": 1,
  "gemini-2.5-pro": 1,
  "claude-opus-4-1": 1,

  "gpt-4.1": 2,
  "gpt-4o": 2,
  "gpt-5-mini": 2,
  "claude-haiku-4-5": 2,
  "gemini-2.5-flash": 2,
  "deepseek-reasoner": 2,
  "deepseek-chat": 2,
  "mistral-large": 2,
  "mistral-medium-3": 2,
  "llama-4-maverick": 2,
  "llama-3.3-70b": 2,

  "gpt-5-nano": 3,
  "gpt-4o-mini": 3,
  "gemini-2.5-flash-lite": 3,
  "mistral-small-3-2": 3,
  "ministral-8b": 3,
  "llama-4-scout": 3,
  "llama-3.1-8b": 3,
};

/** Task-specific overrides on top of BASE_TIER. */
const OVERRIDES: Partial<Record<TaskType, Record<string, Tier>>> = {
  // Short, well-specified tasks: mid models match frontier accuracy; small models are "good enough".
  classification: {
    "gpt-4.1": 1, "gpt-4o": 1, "gpt-5-mini": 1, "claude-haiku-4-5": 1, "gemini-2.5-flash": 1,
    "deepseek-chat": 1, "deepseek-reasoner": 1, "mistral-medium-3": 1, "mistral-large": 1,
    "llama-4-maverick": 1, "llama-3.3-70b": 1,
    "gpt-5-nano": 2, "gpt-4o-mini": 2, "gemini-2.5-flash-lite": 2, "mistral-small-3-2": 2, "llama-4-scout": 2,
  },
  summarisation: {
    "gpt-5-mini": 1, "claude-haiku-4-5": 1, "gemini-2.5-flash": 1, "deepseek-chat": 1,
    "gpt-5-nano": 2, "gemini-2.5-flash-lite": 2, "gpt-4o-mini": 2, "mistral-small-3-2": 2,
  },
  // Code: SWE-bench-style results put Haiku 4.5 and DeepSeek close to frontier; small open models fall off.
  code: {
    "claude-haiku-4-5": 1,
    "gemini-2.5-flash-lite": 3, "llama-3.3-70b": 3, "llama-4-maverick": 3, "mistral-medium-3": 2,
  },
  // Agentic / multi-step tool use is where small models break first.
  agentic: {
    "gemini-2.5-pro": 2, "gpt-4o": 3, "gpt-4.1": 2, "deepseek-chat": 3, "mistral-large": 3,
    "mistral-medium-3": 3, "llama-4-maverick": 3, "llama-3.3-70b": 3,
  },
};

export function tierFor(modelId: string, task: TaskType): Tier {
  return OVERRIDES[task]?.[modelId] ?? BASE_TIER[modelId] ?? 3;
}

/** Worst tier that still satisfies the user's requirement. */
export const MAX_TIER: Record<QualityRequirement, Tier> = {
  frontier: 1,
  good: 2,
  cheapest: 3,
};

export function meetsRequirement(modelId: string, task: TaskType, quality: QualityRequirement): boolean {
  return tierFor(modelId, task) <= MAX_TIER[quality];
}

export const TIER_LABEL: Record<Tier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Basic",
};
