import { describe, expect, it } from "vitest";
import {
  ASSUMPTIONS,
  baseCostPerRequest,
  cachedCostPerRequest,
  calculateLine,
  calculateReport,
  pickDowngrade,
} from "../src/lib/engine";
import { getModel } from "../src/lib/models";
import type { WorkloadLine } from "../src/lib/schema";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Support bot",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    inputTokens: 1_500,
    outputTokens: 300,
    taskType: "chat",
    quality: "good",
    cachedPrefixPct: 50,
    batchablePct: 0,
    ...overrides,
  };
}

describe("cost engine", () => {
  it("1-3. GPT-4o baseline equals $675/month ($375 input + $300 output)", () => {
    const line = makeLine();
    const res = calculateLine(line);

    expect(res.currentInputMonthly).toBeCloseTo(375, 6);
    expect(res.currentOutputMonthly).toBeCloseTo(300, 6);
    expect(res.currentMonthly).toBeCloseTo(675, 6);
  });

  it("4. zero requests produce zero cost and zero savings", () => {
    const res = calculateLine(makeLine({ requestsPerMonth: 0 }));
    expect(res.currentMonthly).toBe(0);
    expect(res.optimisedMonthly).toBe(0);
    expect(res.savings).toBe(0);
    expect(res.levers).toEqual({ downgrade: 0, routing: 0, caching: 0, batch: 0 });
  });

  it("5. zero caching produces zero caching savings", () => {
    const res = calculateLine(makeLine({ cachedPrefixPct: 0 }));
    expect(res.levers.caching).toBe(0);
  });

  it("6. zero batch eligibility produces zero batch savings", () => {
    const res = calculateLine(makeLine({ batchablePct: 0 }));
    expect(res.levers.batch).toBe(0);
  });

  it("7. model downgrade uses the cheapest eligible model and respects quality tier", () => {
    const line = makeLine({
      modelId: "claude-opus-4-1",
      taskType: "agentic",
      quality: "frontier",
      cachedPrefixPct: 0,
    });
    const picked = pickDowngrade(line);
    expect(picked.legacy).toBeFalsy();
    const s = { inputTokens: line.inputTokens, outputTokens: line.outputTokens, prefixFrac: 0 };
    expect(baseCostPerRequest(picked, s)).toBeLessThan(baseCostPerRequest(getModel("claude-opus-4-1"), s));

    const res = calculateLine(line);
    expect(res.recommendedModelId).toBe(picked.id);
    expect(res.stages.afterDowngrade).toBeCloseTo(line.requestsPerMonth * baseCostPerRequest(picked, s), 6);
  });

  it("8-9. never double-counts levers and savings never exceed original cost", () => {
    const line = makeLine({
      modelId: "claude-opus-4-1",
      requestsPerMonth: 250_000,
      inputTokens: 3_000,
      outputTokens: 600,
      taskType: "rag",
      quality: "good",
      cachedPrefixPct: 60,
      batchablePct: 40,
    });
    const r = calculateLine(line);
    const leverSum = r.levers.downgrade + r.levers.routing + r.levers.caching + r.levers.batch;

    expect(r.currentMonthly - r.optimisedMonthly).toBeCloseTo(leverSum, 6);
    expect(r.savings).toBeCloseTo(leverSum, 6);
    expect(r.savings).toBeLessThanOrEqual(r.currentMonthly);
    expect(r.optimisedMonthly).toBeGreaterThanOrEqual(0);
    // Every stage must be monotonically non-increasing.
    expect(r.stages.afterDowngrade).toBeLessThanOrEqual(r.stages.current + 1e-9);
    expect(r.stages.afterRouting).toBeLessThanOrEqual(r.stages.afterDowngrade + 1e-9);
    expect(r.stages.afterCaching).toBeLessThanOrEqual(r.stages.afterRouting + 1e-9);
    expect(r.stages.afterBatch).toBeLessThanOrEqual(r.stages.afterCaching + 1e-9);
  });

  it("10. multiple workload lines produce the exact combined total", () => {
    const a = makeLine({ id: "a", modelId: "gpt-4o", requestsPerMonth: 100_000, inputTokens: 1_500, outputTokens: 300 });
    const b = makeLine({
      id: "b",
      modelId: "claude-sonnet-4-5",
      requestsPerMonth: 10_000,
      inputTokens: 2_000,
      outputTokens: 500,
      taskType: "code",
      quality: "frontier",
      cachedPrefixPct: 20,
      batchablePct: 10,
    });
    const ra = calculateLine(a);
    const rb = calculateLine(b);
    const report = calculateReport([a, b]);

    expect(report.totals.currentMonthly).toBeCloseTo(ra.currentMonthly + rb.currentMonthly, 6);
    expect(report.totals.optimisedMonthly).toBeCloseTo(ra.optimisedMonthly + rb.optimisedMonthly, 6);
    expect(report.totals.monthlySavings).toBeCloseTo(ra.savings + rb.savings, 6);
    expect(report.totals.annualSavings).toBeCloseTo(report.totals.monthlySavings * 12, 6);
  });

  it("applies caching using provider cache read/write rates and respects models without caching", () => {
    const opus = getModel("claude-opus-4-5");
    const noCache = cachedCostPerRequest(opus, { inputTokens: 2000, outputTokens: 500, prefixFrac: 0 });
    const withCache = cachedCostPerRequest(opus, { inputTokens: 2000, outputTokens: 500, prefixFrac: 0.8 });
    expect(withCache).toBeLessThan(noCache);

    const mistral = getModel("mistral-large");
    const mistralBase = baseCostPerRequest(mistral, { inputTokens: 2000, outputTokens: 500, prefixFrac: 0.8 });
    const mistralCached = cachedCostPerRequest(mistral, { inputTokens: 2000, outputTokens: 500, prefixFrac: 0.8 });
    expect(mistralCached).toBe(mistralBase);
  });

  it("applies batch pricing only to deferrable traffic and respects models without a batch API", () => {
    const noBatch = calculateLine(
      makeLine({
        modelId: "deepseek-chat",
        requestsPerMonth: 100_000,
        inputTokens: 1_000,
        outputTokens: 500,
        taskType: "classification",
        quality: "frontier",
        cachedPrefixPct: 0,
        batchablePct: 100,
      }),
    );
    expect(noBatch.recommendedModelId).toBe("deepseek-chat");
    expect(noBatch.levers.batch).toBe(0);

    const withBatch = calculateLine(
      makeLine({
        modelId: "gpt-5",
        requestsPerMonth: 100_000,
        inputTokens: 1_000,
        outputTokens: 500,
        taskType: "agentic",
        quality: "frontier",
        cachedPrefixPct: 0,
        batchablePct: 100,
      }),
    );
    expect(withBatch.levers.batch).toBeCloseTo(withBatch.stages.afterCaching * 0.5, 6);
    expect(withBatch.stages.afterBatch).toBeCloseTo(withBatch.stages.afterCaching * 0.5, 6);
  });

  it("handles negative, NaN, and out-of-range numeric inputs safely", () => {
    const res = calculateLine(
      makeLine({
        requestsPerMonth: -500,
        inputTokens: Number.NaN,
        outputTokens: -10,
        cachedPrefixPct: 200,
        batchablePct: -50,
      }),
    );
    expect(res.currentMonthly).toBe(0);
    expect(res.optimisedMonthly).toBe(0);
    expect(res.savings).toBe(0);
  });

  it("classifies reports as efficient (<$50/mo) and big (>$1,000/mo) with flat 20% Meterline discount", () => {
    const tiny = calculateReport([
      makeLine({
        modelId: "llama-3.1-8b",
        requestsPerMonth: 1_000,
        inputTokens: 500,
        outputTokens: 100,
        taskType: "classification",
        quality: "cheapest",
        cachedPrefixPct: 0,
        batchablePct: 0,
      }),
    ]);
    expect(tiny.verdict).toBe("efficient");
    expect(tiny.totals.monthlySavings).toBeLessThan(ASSUMPTIONS.efficientThresholdUsd);

    const big = calculateReport([
      makeLine({
        modelId: "claude-opus-4-1",
        requestsPerMonth: 200_000,
        inputTokens: 2_000,
        outputTokens: 500,
        taskType: "chat",
        quality: "good",
        cachedPrefixPct: 50,
        batchablePct: 0,
      }),
    ]);
    expect(big.verdict).toBe("big");
    expect(big.totals.monthlySavings).toBeGreaterThan(ASSUMPTIONS.bigSavingsThresholdUsd);
    expect(big.totals.meterlineExtraMonthly).toBeCloseTo(
      big.totals.optimisedMonthly * ASSUMPTIONS.meterlineDiscount,
      6,
    );
    expect(big.totals.withMeterlineMonthly).toBeCloseTo(
      big.totals.optimisedMonthly - big.totals.meterlineExtraMonthly,
      6,
    );
  });
});
