/**
 * Deterministic cost engine. No AI here: same input → same output, always.
 *
 * Levers are applied in a fixed order, and each lever is priced on the
 * *output* of the previous one. Each lever's saving is the difference
 * between consecutive stages, so savings can never be double-counted:
 *   current − final  ==  downgrade + routing + caching + batch   (exactly)
 *
 * Order and why:
 *  1. Model downgrade — biggest lever and it changes the unit prices every
 *     later lever is computed on. Caching savings on a model we're telling
 *     you to replace are not real, so we pick the model first.
 *  2. Routing — split easy traffic off the (possibly new) model to a small
 *     model from the same provider.
 *  3. Prompt caching — applies to every request on each remaining model,
 *     needs no latency trade-off, so it comes before batch.
 *  4. Batch — only for the share of requests that can wait 24h. For those,
 *     we take whichever is cheaper: cached real-time price or batch price.
 *     We don't stack caching and batch discounts on the same request,
 *     because providers differ on whether they combine (conservative).
 *  5. Meterline committed capacity — flat 20% off the final list cost,
 *     reported separately from the "optimised" headline.
 */
import { MODELS, getModel, type ModelPrice } from "./models";
import { meetsRequirement, tierFor, TIER_LABEL, type Tier } from "./tiers";
import type { TaskType, WorkloadLine } from "./schema";

export const ASSUMPTIONS = {
  /** Share of prefix tokens served from cache; the rest pay the cache-write price. */
  cacheHitRate: 0.9,
  /**
   * Share of requests a router can safely send to a small model, per task.
   * Conservative defaults — see ARCHITECTURE.md for reasoning.
   */
  routingShare: {
    chat: 0.3,
    rag: 0.3,
    summarisation: 0.2,
    code: 0.15,
    agentic: 0.1,
    classification: 0, // already a "small model" task; downgrade covers it
  } satisfies Record<TaskType, number>,
  /** Router model must be at most this fraction of the main model's per-request cost to be worth it. */
  routingMaxCostRatio: 0.5,
  /**
   * Recommend a replacement from the user's CURRENT provider only. Switching vendors means a
   * new contract, new API keys, prompt re-tuning and an eval pass, so it is not a like-for-like
   * saving. Cheaper cross-provider models are still listed in the comparison table as options.
   */
  sameProviderRecommendation: true,
  /** Meterline committed-use discount (assumed flat, off list price). */
  meterlineDiscount: 0.2,
  /** Below this monthly saving we say "you're already efficient". */
  efficientThresholdUsd: 50,
  /** Above this monthly saving we surface Meterline prominently. */
  bigSavingsThresholdUsd: 1000,
} as const;

export type LeverKey = "downgrade" | "routing" | "caching" | "batch";
export type LeverBreakdown = Record<LeverKey, number>;

export interface ModelOption {
  modelId: string;
  monthlyCost: number;
  tier: Tier;
  tierLabel: string;
  tradeoff: string;
}

export interface LineResult {
  lineId: string;
  label: string;
  currentModelId: string;
  currentInputMonthly: number;
  currentOutputMonthly: number;
  currentMonthly: number;
  recommendedModelId: string;
  routing: { modelId: string; share: number } | null;
  optimisedMonthly: number;
  savings: number;
  levers: LeverBreakdown;
  /** Stage costs after each lever, for transparency. */
  stages: { current: number; afterDowngrade: number; afterRouting: number; afterCaching: number; afterBatch: number };
  reason: string;
  options: ModelOption[];
}

export type Verdict = "efficient" | "moderate" | "big";

export interface ReportResult {
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimisedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPct: number;
    levers: LeverBreakdown;
    meterlineExtraMonthly: number;
    withMeterlineMonthly: number;
  };
  verdict: Verdict;
}

// ───────────────────────── pricing primitives ─────────────────────────

const PER_M = 1_000_000;

interface Shape {
  inputTokens: number;
  outputTokens: number;
  /** fraction 0..1 of input tokens that are a repeated prefix */
  prefixFrac: number;
}

/** List-price cost of one request. */
export function baseCostPerRequest(m: ModelPrice, s: Shape): number {
  return (s.inputTokens * m.input + s.outputTokens * m.output) / PER_M;
}

/** Cost of one real-time request with prompt caching enabled (never worse than base). */
export function cachedCostPerRequest(m: ModelPrice, s: Shape): number {
  const base = baseCostPerRequest(m, s);
  if (m.cacheRead === null || m.cacheWrite === null || s.prefixFrac <= 0) return base;
  const h = ASSUMPTIONS.cacheHitRate;
  const prefix = s.inputTokens * s.prefixFrac;
  const rest = s.inputTokens - prefix;
  const prefixCost = prefix * (h * m.cacheRead + (1 - h) * m.cacheWrite);
  const cached = (rest * m.input + prefixCost + s.outputTokens * m.output) / PER_M;
  return Math.min(base, cached);
}

/** Cost of one request sent through the provider's batch API (no caching stacked). */
export function batchCostPerRequest(m: ModelPrice, s: Shape): number {
  return baseCostPerRequest(m, s) * (1 - m.batchDiscount);
}

// ───────────────────────── model selection ─────────────────────────

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(Math.max(n, min), max);
}

function shapeOf(line: WorkloadLine): Shape {
  return {
    inputTokens: clamp(line.inputTokens, 0, Number.MAX_SAFE_INTEGER),
    outputTokens: clamp(line.outputTokens, 0, Number.MAX_SAFE_INTEGER),
    prefixFrac: clamp(line.cachedPrefixPct, 0, 100) / 100,
  };
}

/** Recommendable models that meet the line's quality bar, cheapest first (by list cost). */
export function eligibleModels(line: WorkloadLine): ModelPrice[] {
  const s = shapeOf(line);
  return MODELS.filter((m) => !m.legacy && meetsRequirement(m.id, line.taskType, line.quality)).sort(
    (a, b) => baseCostPerRequest(a, s) - baseCostPerRequest(b, s) || a.id.localeCompare(b.id),
  );
}

/** Cheapest eligible model from the current provider, or the current model if nothing eligible is cheaper. */
export function pickDowngrade(line: WorkloadLine): ModelPrice {
  const current = getModel(line.modelId);
  const s = shapeOf(line);
  const best = eligibleModels(line).find(
    (m) => !ASSUMPTIONS.sameProviderRecommendation || m.provider === current.provider,
  );
  if (!best) return current;
  return baseCostPerRequest(best, s) < baseCostPerRequest(current, s) ? best : current;
}

/** Cheapest small model from the same provider that is meaningfully cheaper; null if none. */
export function pickRouter(main: ModelPrice, line: WorkloadLine): ModelPrice | null {
  const share = ASSUMPTIONS.routingShare[line.taskType];
  if (share <= 0) return null;
  const s = shapeOf(line);
  const mainCost = baseCostPerRequest(main, s);
  const candidates = MODELS.filter(
    (m) => !m.legacy && m.provider === main.provider && m.size === "small" && m.id !== main.id,
  ).sort((a, b) => baseCostPerRequest(a, s) - baseCostPerRequest(b, s));
  const router = candidates[0];
  if (!router) return null;
  return baseCostPerRequest(router, s) <= mainCost * ASSUMPTIONS.routingMaxCostRatio ? router : null;
}

// ───────────────────────── per-line calculation ─────────────────────────

interface Portion {
  model: ModelPrice;
  requests: number;
}

function costCached(p: Portion, s: Shape): number {
  return p.requests * cachedCostPerRequest(p.model, s);
}

function costCachedOrBatched(p: Portion, s: Shape, batchFrac: number): number {
  const realtime = cachedCostPerRequest(p.model, s);
  const deferred = Math.min(realtime, batchCostPerRequest(p.model, s));
  return p.requests * ((1 - batchFrac) * realtime + batchFrac * deferred);
}

export function calculateLine(line: WorkloadLine): LineResult {
  const s = shapeOf(line);
  const R = clamp(line.requestsPerMonth, 0, Number.MAX_SAFE_INTEGER);
  const current = getModel(line.modelId);

  // Stage 0: what they pay today (list price; we assume no caching/batch in use today).
  const currentInputMonthly = (R * s.inputTokens * current.input) / PER_M;
  const currentOutputMonthly = (R * s.outputTokens * current.output) / PER_M;
  const s0 = currentInputMonthly + currentOutputMonthly;

  // Stage 1: downgrade.
  const target = pickDowngrade(line);
  const s1 = Math.min(s0, R * baseCostPerRequest(target, s));

  // Stage 2: routing a share of easy traffic to a small model.
  const router = pickRouter(target, line);
  const share = router ? ASSUMPTIONS.routingShare[line.taskType] : 0;
  const portions: Portion[] = [{ model: target, requests: R * (1 - share) }];
  if (router) portions.push({ model: router, requests: R * share });
  const s2 = Math.min(s1, portions.reduce((sum, p) => sum + p.requests * baseCostPerRequest(p.model, s), 0));

  // Stage 3: caching on whatever models remain.
  const s3 = Math.min(s2, portions.reduce((sum, p) => sum + costCached(p, s), 0));

  // Stage 4: batch for the deferrable share (cheaper of cached-realtime vs batch).
  const batchFrac = clamp(line.batchablePct, 0, 100) / 100;
  const s4 = Math.max(0, Math.min(s3, portions.reduce((sum, p) => sum + costCachedOrBatched(p, s, batchFrac), 0)));

  const levers: LeverBreakdown = {
    downgrade: Math.max(0, s0 - s1),
    routing: Math.max(0, s1 - s2),
    caching: Math.max(0, s2 - s3),
    batch: Math.max(0, s3 - s4),
  };

  return {
    lineId: line.id,
    label: line.label,
    currentModelId: current.id,
    currentInputMonthly,
    currentOutputMonthly,
    currentMonthly: s0,
    recommendedModelId: target.id,
    routing: router ? { modelId: router.id, share } : null,
    optimisedMonthly: s4,
    savings: Math.max(0, s0 - s4),
    levers,
    stages: { current: s0, afterDowngrade: s1, afterRouting: s2, afterCaching: s3, afterBatch: s4 },
    reason: explain(line, current, target, router, share, levers, s0),
    options: topOptions(line, current, target),
  };
}

// ───────────────────────── explanations ─────────────────────────

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function explain(
  line: WorkloadLine,
  current: ModelPrice,
  target: ModelPrice,
  router: ModelPrice | null,
  share: number,
  levers: LeverBreakdown,
  total: number,
): string {
  if (total <= 0) return "No traffic on this line, so there is nothing to save.";
  const parts: string[] = [];
  if (target.id !== current.id) {
    const tier = TIER_LABEL[tierFor(target.id, line.taskType)].toLowerCase();
    parts.push(`${target.name} is rated ${tier} for this task and costs less per request`);
  }
  if (router) parts.push(`route ~${pct(share)} of easy requests to ${router.name}`);
  if (levers.caching > 0.005) parts.push(`cache the repeated ${line.cachedPrefixPct}% prefix`);
  if (levers.batch > 0.005) parts.push(`send the ${line.batchablePct}% that can wait through the batch API`);
  if (parts.length === 0) {
    return `${current.name} is already the cheapest model that meets your quality bar here, with no caching or batch upside.`;
  }
  const sentence = parts.join(", ").replace(/, ([^,]*)$/, " and $1");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

/**
 * Top 3 options for the comparison table: the recommended (same-provider) model first,
 * then the cheapest eligible models from other providers, so users see the trade-off.
 */
function topOptions(line: WorkloadLine, current: ModelPrice, recommended: ModelPrice): ModelOption[] {
  const s = shapeOf(line);
  const eligible = eligibleModels(line);
  const picks: ModelPrice[] = [];
  if (eligible.some((m) => m.id === recommended.id)) picks.push(recommended);
  for (const m of eligible) {
    if (picks.length >= 3) break;
    if (!picks.some((p) => p.id === m.id)) picks.push(m);
  }
  return picks.map((m) => {
      const tier = tierFor(m.id, line.taskType);
      const notes: string[] = [];
      notes.push(m.provider === current.provider ? "same provider, drop-in swap" : "new provider: new key + prompt re-tuning");
      if (m.cacheRead === null && line.cachedPrefixPct > 0) notes.push("no prompt-caching discount");
      if (m.batchDiscount === 0 && line.batchablePct > 0) notes.push("no batch API");
      return {
        modelId: m.id,
        monthlyCost: clamp(line.requestsPerMonth, 0, Number.MAX_SAFE_INTEGER) * baseCostPerRequest(m, s),
        tier,
        tierLabel: TIER_LABEL[tier],
        tradeoff: notes.join("; "),
      };
    });
}

// ───────────────────────── whole report ─────────────────────────

export function calculateReport(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(calculateLine);
  const sum = (f: (r: LineResult) => number) => results.reduce((a, r) => a + f(r), 0);

  const currentMonthly = sum((r) => r.currentMonthly);
  const optimisedMonthly = sum((r) => r.optimisedMonthly);
  const monthlySavings = currentMonthly - optimisedMonthly;
  const meterlineExtraMonthly = optimisedMonthly * ASSUMPTIONS.meterlineDiscount;

  const verdict: Verdict =
    monthlySavings < ASSUMPTIONS.efficientThresholdUsd
      ? "efficient"
      : monthlySavings > ASSUMPTIONS.bigSavingsThresholdUsd
        ? "big"
        : "moderate";

  return {
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      savingsPct: currentMonthly > 0 ? monthlySavings / currentMonthly : 0,
      levers: {
        downgrade: sum((r) => r.levers.downgrade),
        routing: sum((r) => r.levers.routing),
        caching: sum((r) => r.levers.caching),
        batch: sum((r) => r.levers.batch),
      },
      meterlineExtraMonthly,
      withMeterlineMonthly: optimisedMonthly - meterlineExtraMonthly,
    },
    verdict,
  };
}
