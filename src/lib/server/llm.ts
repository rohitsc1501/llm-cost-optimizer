/**
 * The only place the app talks to an LLM. Bounded on every axis:
 *  - input: max characters enforced before we call
 *  - output: maxOutputTokens
 *  - time: hard timeout via AbortController
 *  - money: a daily spend cap checked BEFORE each call (fails closed)
 */
import "server-only";
import { findModel } from "../models";
import {
  INTAKE_RESPONSE_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
  buildIntakeUserMessage,
  parseIntakeOutput,
  type IntakeParseResult,
} from "../intake";
import { getStore } from "./store";

const TIMEOUT_MS = 10_000;
const MAX_OUTPUT_TOKENS = 1_500;
/** Rough upper bound on prompt size: system prompt + 1,500-char description. */
const WORST_CASE_INPUT_TOKENS = 3_000;

export type IntakeCallResult =
  | IntakeParseResult
  | { ok: false; error: string; reason: "disabled" | "cap" | "timeout" | "upstream" };

function priceFor(model: string): { input: number; output: number } {
  // Use catalog prices when we know the model; otherwise assume a conservative price.
  const m = findModel(model);
  return m ? { input: m.input, output: m.output } : { input: 1, output: 5 };
}

function costUsd(model: string, inTok: number, outTok: number): number {
  const p = priceFor(model);
  return (inTok * p.input + outTok * p.output) / 1_000_000;
}

export function aiIntakeStatus(): { enabled: boolean; reason?: string } {
  const flag = (process.env.AI_INTAKE ?? "").trim().toLowerCase();
  if (flag === "off" || flag === "false" || flag === "0") {
    return { enabled: false, reason: `AI_INTAKE is set to "${process.env.AI_INTAKE}"` };
  }
  const key = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!key) {
    return { enabled: false, reason: "GEMINI_API_KEY is missing or empty" };
  }
  return { enabled: true };
}

export function aiEnabled(): boolean {
  return aiIntakeStatus().enabled;
}

// Log AI intake status once on server boot so a disabled state is impossible to miss in logs.
let loggedBootStatus = false;
export function logAiBootStatus(): void {
  if (loggedBootStatus) return;
  loggedBootStatus = true;
  const status = aiIntakeStatus();
  const model = (process.env.GEMINI_MODEL ?? "").trim() || "gemini-2.5-flash-lite";
  const cap = Math.min(Number(process.env.LLM_DAILY_CAP_USD ?? 1), 5);
  if (status.enabled) {
    console.info(`[llm] AI intake is ON (model=${model}, dailyCapUsd=${cap})`);
  } else {
    console.warn(`[llm] AI intake is OFF (${status.reason})`);
  }
}

logAiBootStatus();

export async function runIntake(description: string): Promise<IntakeCallResult> {
  if (!aiEnabled()) {
    return { ok: false, reason: "disabled", error: "AI intake is turned off right now." };
  }
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = (process.env.GEMINI_MODEL ?? "").trim() || "gemini-2.5-flash-lite";
  const cap = Math.min(Number(process.env.LLM_DAILY_CAP_USD ?? 1), 5);
  const store = getStore();

  // Spend cap — fail closed if we cannot read the counter.
  let spent: number;
  try {
    spent = await store.llmSpendToday();
  } catch (err) {
    console.error("[llm] cannot read spend counter", err);
    return { ok: false, reason: "cap", error: "AI intake is temporarily unavailable." };
  }
  const worstCase = costUsd(model, WORST_CASE_INPUT_TOKENS, MAX_OUTPUT_TOKENS);
  if (spent + worstCase > cap) {
    return { ok: false, reason: "cap", error: "Today's AI budget is used up. The manual form works the same." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: buildIntakeUserMessage(description) }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            responseMimeType: "application/json",
            responseSchema: INTAKE_RESPONSE_SCHEMA,
          },
        }),
      },
    );

    if (!res.ok) {
      // HTTP errors are not billed by the provider, so no spend is recorded here.
      console.error("[llm] upstream error", res.status, await res.text().catch(() => ""));
      return { ok: false, reason: "upstream", error: "The AI service returned an error." };
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
    };
    const u = data.usageMetadata;
    const spentNow = u
      ? costUsd(model, u.promptTokenCount ?? 0, (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0))
      : worstCase;
    await store.addLlmSpend(spentNow).catch((e) => console.error("[llm] spend record failed", e));

    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return parseIntakeOutput(text);
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    await store.addLlmSpend(worstCase).catch(() => undefined);
    return aborted
      ? { ok: false, reason: "timeout", error: "The AI took too long to respond." }
      : { ok: false, reason: "upstream", error: "Could not reach the AI service." };
  } finally {
    clearTimeout(timer);
  }
}
