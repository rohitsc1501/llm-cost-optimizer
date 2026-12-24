"use client";

import { useState } from "react";
import { MODELS, PROVIDERS, type ProviderId } from "@/lib/models";
import {
  LIMITS,
  QUALITY,
  QUALITY_LABEL,
  TASK_LABEL,
  TASK_TYPES,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/schema";

interface Props {
  line: WorkloadLine;
  index: number;
  inferred: string[];
  canRemove: boolean;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}

const providerOrder = Object.keys(PROVIDERS) as ProviderId[];

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-amber-800">
      AI guess, please check
    </span>
  );
}

function NumberField(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: string;
  inferred: boolean;
  onChange: (n: number) => void;
}) {
  const hintId = props.hint ? `${props.id}-hint` : undefined;
  // While the user is typing we keep their raw text (it may be empty or partial).
  // Only complete, valid numbers are pushed up; we never snap an empty field to the
  // minimum mid-edit (that turned "clear, type 2000" into 12000).
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (Number.isFinite(props.value) ? String(props.value) : "");
  const draftNum = draft === null ? props.value : Number(draft);
  const invalid =
    draft !== null && (draft.trim() === "" || !Number.isFinite(draftNum) || draftNum < props.min || draftNum > props.max);
  const errorId = `${props.id}-error`;
  return (
    <div>
      <label htmlFor={props.id} className="field-label">
        {props.label}
        <InferredBadge show={props.inferred} />
      </label>
      <div className="relative">
        <input
          id={props.id}
          type="number"
          inputMode="numeric"
          className="field-input pr-12"
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          value={shown}
          data-inferred={props.inferred}
          aria-describedby={[hintId, invalid ? errorId : null].filter(Boolean).join(" ") || undefined}
          aria-invalid={invalid || undefined}
          suppressHydrationWarning
          onFocus={() => setDraft(Number.isFinite(props.value) ? String(props.value) : "")}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const n = Number(raw);
            if (raw.trim() !== "" && Number.isFinite(n) && n >= props.min && n <= props.max) {
              props.onChange(n);
            }
          }}
        />
        {props.suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-500">
            {props.suffix}
          </span>
        )}
      </div>
      {invalid && (
        <p id={errorId} className="mt-1 text-xs text-red-700">
          Enter a number from {props.min.toLocaleString("en-US")} to {props.max.toLocaleString("en-US")}. Leaving the
          field keeps the last valid value ({props.value.toLocaleString("en-US")}).
        </p>
      )}
      {props.hint && (
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          {props.hint}
        </p>
      )}
    </div>
  );
}

export function WorkloadLineEditor({ line, index, inferred, canRemove, onChange, onRemove }: Props) {
  const id = (f: string) => `line-${line.id}-${f}`;
  const isInf = (f: string) => inferred.includes(f);

  return (
    <fieldset className="card p-4 sm:p-5">
      <legend className="sr-only">Workload {index + 1}</legend>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-bold text-brand">
          {index + 1}
        </span>
        <label htmlFor={id("label")} className="sr-only">
          Workload name
        </label>
        <input
          id={id("label")}
          className="field-input max-w-xs font-semibold"
          placeholder={`Workload ${index + 1} (e.g. Support bot)`}
          maxLength={LIMITS.maxLabel}
          value={line.label}
          suppressHydrationWarning
          onChange={(e) => onChange({ label: e.target.value })}
        />
        {canRemove && (
          <button type="button" onClick={onRemove} className="ml-auto text-sm text-slate-500 hover:text-red-600">
            Remove<span className="sr-only"> workload {index + 1}</span>
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor={id("model")} className="field-label">
            Current model
            <InferredBadge show={isInf("modelId")} />
          </label>
          <select
            id={id("model")}
            className="field-input"
            value={line.modelId}
            data-inferred={isInf("modelId")}
            suppressHydrationWarning
            onChange={(e) => onChange({ modelId: e.target.value })}
          >
            {providerOrder.map((p) => (
              <optgroup key={p} label={PROVIDERS[p].name}>
                {MODELS.filter((m) => m.provider === p).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={id("task")} className="field-label">
            Task type
            <InferredBadge show={isInf("taskType")} />
          </label>
          <select
            id={id("task")}
            className="field-input"
            value={line.taskType}
            data-inferred={isInf("taskType")}
            suppressHydrationWarning
            onChange={(e) => onChange({ taskType: e.target.value as TaskType })}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABEL[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={id("quality")} className="field-label">
            Quality requirement
            <InferredBadge show={isInf("quality")} />
          </label>
          <select
            id={id("quality")}
            className="field-input"
            value={line.quality}
            data-inferred={isInf("quality")}
            suppressHydrationWarning
            onChange={(e) => onChange({ quality: e.target.value as QualityRequirement })}
          >
            {QUALITY.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABEL[q]}
              </option>
            ))}
          </select>
        </div>

        <NumberField
          id={id("requests")}
          label="Requests / month"
          value={line.requestsPerMonth}
          min={0}
          max={LIMITS.maxRequests}
          step={1000}
          inferred={isInf("requestsPerMonth")}
          onChange={(n) => onChange({ requestsPerMonth: Math.round(n) })}
        />
        <NumberField
          id={id("in")}
          label="Avg input tokens"
          value={line.inputTokens}
          min={1}
          max={LIMITS.maxInputTokens}
          step={100}
          hint="~750 words ≈ 1,000 tokens"
          inferred={isInf("inputTokens")}
          onChange={(n) => onChange({ inputTokens: Math.round(n) })}
        />
        <NumberField
          id={id("out")}
          label="Avg output tokens"
          value={line.outputTokens}
          min={1}
          max={LIMITS.maxOutputTokens}
          step={50}
          inferred={isInf("outputTokens")}
          onChange={(n) => onChange({ outputTokens: Math.round(n) })}
        />
        <NumberField
          id={id("cache")}
          label="Repeated prefix"
          suffix="%"
          value={line.cachedPrefixPct}
          min={0}
          max={100}
          hint="Share of input that's identical every call (system prompt, shared docs)"
          inferred={isInf("cachedPrefixPct")}
          onChange={(n) => onChange({ cachedPrefixPct: n })}
        />
        <NumberField
          id={id("batch")}
          label="Can wait 24h"
          suffix="%"
          value={line.batchablePct}
          min={0}
          max={100}
          hint="Share of requests that don't need an instant answer"
          inferred={isInf("batchablePct")}
          onChange={(n) => onChange({ batchablePct: n })}
        />
      </div>
    </fieldset>
  );
}
