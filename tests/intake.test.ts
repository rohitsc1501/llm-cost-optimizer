import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "../src/lib/intake";

const VALID_LINE = {
  label: "Support bot",
  modelId: "gpt-4o",
  requestsPerMonth: 40000,
  inputTokens: 3500,
  outputTokens: 300,
  taskType: "chat",
  quality: "good",
  cachedPrefixPct: 60,
  batchablePct: 0,
  inferred: ["inputTokens", "outputTokens", "cachedPrefixPct"],
};

describe("LLM intake output validation", () => {
  it("parses valid structured JSON and strips duplicate inferred entries", () => {
    const raw = JSON.stringify({
      lines: [{ ...VALID_LINE, inferred: ["inputTokens", "inputTokens", "outputTokens"] }],
      notes: "Assumed long system prompt adds 2000 input tokens.",
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.lines).toHaveLength(1);
    expect(res.lines[0]?.modelId).toBe("gpt-4o");
    expect(res.lines[0]?.inferred).toEqual(["inputTokens", "outputTokens"]);
    expect(res.notes).toContain("system prompt");
  });

  it("handles JSON wrapped in markdown code fences", () => {
    const raw = "```json\n" + JSON.stringify({ lines: [VALID_LINE] }) + "\n```";
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
  });

  it("rejects non-JSON text cleanly without throwing", () => {
    const res = parseIntakeOutput("Sure! Here is your breakdown: 40k chats on GPT-4.");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toMatch(/valid JSON/i);
  });

  it("rejects unknown modelId values that are not in the catalog", () => {
    const raw = JSON.stringify({
      lines: [{ ...VALID_LINE, modelId: "gpt-99-imaginary" }],
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("modelId");
  });

  it("rejects out-of-range percentages and empty lines array", () => {
    const badPct = parseIntakeOutput(JSON.stringify({ lines: [{ ...VALID_LINE, cachedPrefixPct: 150 }] }));
    expect(badPct.ok).toBe(false);

    const empty = parseIntakeOutput(JSON.stringify({ lines: [] }));
    expect(empty.ok).toBe(false);
  });

  it("Test A: preserves exact GPT-4o customer support chatbot values", () => {
    const raw = JSON.stringify({
      workload_name: "Customer Support Chatbot",
      current_model: "GPT-4o",
      task_type: "Chat",
      quality_requirement: "Good enough is fine",
      requests_per_month: 50000,
      avg_input_tokens: 2000,
      avg_output_tokens: 500,
      repeated_prefix: 40,
      can_wait_24h: 0,
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const line = res.lines[0]!;
    expect(line.label).toBe("Customer Support Chatbot");
    expect(line.modelId).toBe("gpt-4o");
    expect(line.taskType).toBe("chat");
    expect(line.quality).toBe("good");
    expect(line.requestsPerMonth).toBe(50000);
    expect(line.inputTokens).toBe(2000);
    expect(line.outputTokens).toBe(500);
    expect(line.cachedPrefixPct).toBe(40);
    expect(line.batchablePct).toBe(0);
    expect(line.inferred).toEqual([]);
  });

  it("Test B: preserves exact GPT-4o document summarization values and maps High quality to frontier", () => {
    const raw = JSON.stringify({
      workload_name: "Document Summarization",
      current_model: "GPT-4o",
      task_type: "Summarisation",
      quality_requirement: "High quality",
      requests_per_month: 25000,
      avg_input_tokens: 6000,
      avg_output_tokens: 800,
      repeated_prefix: 30,
      can_wait_24h: 90,
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const line = res.lines[0]!;
    expect(line.label).toBe("Document Summarization");
    expect(line.modelId).toBe("gpt-4o");
    expect(line.taskType).toBe("summarisation");
    expect(line.quality).toBe("frontier");
    expect(line.requestsPerMonth).toBe(25000);
    expect(line.inputTokens).toBe(6000);
    expect(line.outputTokens).toBe(800);
    expect(line.cachedPrefixPct).toBe(30);
    expect(line.batchablePct).toBe(90);
    expect(line.inferred).toEqual([]);
  });

  it("Test C: preserves exact Claude Sonnet 4.5 code generation values and maps Highest / Premium to frontier", () => {
    const raw = JSON.stringify({
      workload_name: "Code Generation",
      current_model: "Claude Sonnet 4.5",
      task_type: "Code generation",
      quality_requirement: "Highest / Premium",
      requests_per_month: 15000,
      avg_input_tokens: 3500,
      avg_output_tokens: 2000,
      repeated_prefix: 15,
      can_wait_24h: 5,
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const line = res.lines[0]!;
    expect(line.label).toBe("Code Generation");
    expect(line.modelId).toBe("claude-sonnet-4-5");
    expect(line.taskType).toBe("code");
    expect(line.quality).toBe("frontier");
    expect(line.requestsPerMonth).toBe(15000);
    expect(line.inputTokens).toBe(3500);
    expect(line.outputTokens).toBe(2000);
    expect(line.cachedPrefixPct).toBe(15);
    expect(line.batchablePct).toBe(5);
    expect(line.inferred).toEqual([]);
  });

  it("marks null fields as inferred instead of silently pretending they were extracted", () => {
    const raw = JSON.stringify({
      workload_name: "Support Bot",
      current_model: "GPT-4o",
      task_type: "Chat",
      quality_requirement: null,
      requests_per_month: 50000,
      avg_input_tokens: null,
      avg_output_tokens: null,
      repeated_prefix: 40,
      can_wait_24h: 0,
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const line = res.lines[0]!;
    expect(line.modelId).toBe("gpt-4o");
    expect(line.requestsPerMonth).toBe(50000);
    expect(line.cachedPrefixPct).toBe(40);
    expect(line.inferred).toEqual(["quality", "inputTokens", "outputTokens"]);
  });

  it("rejects unrecognized explicit current_model instead of substituting another model", () => {
    const raw = JSON.stringify({
      workload_name: "Test",
      current_model: "Imaginary-Model-99",
      task_type: "Chat",
      quality_requirement: "Good enough is fine",
      requests_per_month: 1000,
      avg_input_tokens: 500,
      avg_output_tokens: 100,
      repeated_prefix: 10,
      can_wait_24h: 0,
    });
    const res = parseIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error).toContain("Imaginary-Model-99");
  });
});
