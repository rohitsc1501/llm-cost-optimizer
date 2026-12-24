/**
 * Shared Zod schemas. The same schema validates: the manual form, the
 * report API body, and (with extras) the LLM intake output.
 */
import { z } from "zod";
import { MODEL_IDS } from "./models";

export const TASK_TYPES = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABEL: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY = ["frontier", "good", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY)[number];

export const QUALITY_LABEL: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const LIMITS = {
  maxLines: 10,
  maxRequests: 10_000_000_000,
  maxInputTokens: 2_000_000,
  maxOutputTokens: 200_000,
  maxLabel: 60,
  maxIntakeChars: 1_500,
} as const;

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().max(LIMITS.maxLabel).default(""),
  modelId: z.enum(MODEL_IDS),
  requestsPerMonth: z.number().int().min(0).max(LIMITS.maxRequests),
  inputTokens: z.number().int().min(1).max(LIMITS.maxInputTokens),
  outputTokens: z.number().int().min(1).max(LIMITS.maxOutputTokens),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY),
  /** % of input tokens that are a repeated prefix (system prompt, shared context) */
  cachedPrefixPct: z.number().min(0).max(100),
  /** % of requests that can wait up to 24h */
  batchablePct: z.number().min(0).max(100),
});
export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(LIMITS.maxLines),
});
export type Workload = z.infer<typeof workloadSchema>;

export const SPEND_BANDS = ["<1k", "1k-10k", "10k-50k", "50k+"] as const;

export const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9_-]{8,24}$/),
  email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(100).optional().default(""),
  role: z.string().trim().max(100).optional().default(""),
  spendBand: z.enum(SPEND_BANDS).optional(),
  kind: z.enum(["report", "price_alert", "call"]).default("report"),
  /** Honeypot: real users never fill this in. */
  website: z.string().max(0).optional().default(""),
});
export type LeadInput = z.infer<typeof leadSchema>;

export function newLineId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function defaultLine(id = newLineId()): WorkloadLine {
  return {
    id,
    label: "",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    inputTokens: 1_500,
    outputTokens: 300,
    taskType: "chat",
    quality: "good",
    cachedPrefixPct: 50,
    batchablePct: 0,
  };
}
