"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calculateReport } from "@/lib/engine";
import { LIMITS, defaultLine, newLineId, workloadSchema, type WorkloadLine } from "@/lib/schema";
import type { IntakeLine } from "@/lib/intake";
import { WorkloadLineEditor } from "./WorkloadLineEditor";
import { Results } from "./Results";
import { LeadCapture } from "./LeadCapture";
import { ShareBar } from "./ShareBar";

const STORAGE_KEY = "tokentrim:form:v1";

type InferredMap = Record<string, string[]>;

interface Persisted {
  lines: WorkloadLine[];
  inferred: InferredMap;
  description: string;
  showResults: boolean;
}

type IntakeStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; notes: string }
  | { kind: "error"; message: string };

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

function loadPersisted(): Persisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Persisted>;
    const parsed = workloadSchema.safeParse({ lines: data.lines });
    if (!parsed.success) return null; // stale/corrupt — start fresh
    return {
      lines: parsed.data.lines,
      inferred: data.inferred ?? {},
      description: typeof data.description === "string" ? data.description : "",
      showResults: Boolean(data.showResults),
    };
  } catch {
    return null;
  }
}

export function Calculator() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => [defaultLine("line-1")]);
  const [inferred, setInferred] = useState<InferredMap>({});
  const [description, setDescription] = useState("");
  /** Snapshot of the lines at the moment the user clicked Calculate. Results only change on click. */
  const [calculated, setCalculated] = useState<WorkloadLine[] | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [intake, setIntake] = useState<IntakeStatus>({ kind: "idle" });
  const [formError, setFormError] = useState<string | null>(null);
  const [report, setReport] = useState<{ id: string; url: string; key: string } | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Restore structured form state after mount (avoids SSR hydration mismatch).
  // Keep Step 1 description blank on fresh page loads so old prompts don't linger.
  useEffect(() => {
    const saved = loadPersisted();
    if (saved) {
      setLines(saved.lines);
      setInferred(saved.inferred);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const data: Persisted = { lines, inferred, description: "", showResults: false };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or disabled: the app still works, it just won't persist
    }
  }, [hydrated, lines, inferred]);

  const validation = useMemo(() => workloadSchema.safeParse({ lines }), [lines]);
  const result = useMemo(() => (calculated ? calculateReport(calculated) : null), [calculated]);
  const linesKey = useMemo(() => JSON.stringify(lines), [lines]);
  const calculatedKey = useMemo(() => (calculated ? JSON.stringify(calculated) : null), [calculated]);
  const isStale = calculatedKey !== null && calculatedKey !== linesKey;
  const showResults = calculated !== null;

  // ── line editing ──
  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    // Once a user edits a field, it's no longer an AI guess.
    const fields = Object.keys(patch);
    setInferred((m) => (m[id] ? { ...m, [id]: m[id]!.filter((f) => !fields.includes(f)) } : m));
  };
  const addLine = () => setLines((ls) => [...ls, { ...defaultLine(), id: newLineId() }]);
  const removeLine = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const resetAll = () => {
    setLines([defaultLine("line-1")]);
    setInferred({});
    setDescription("");
    setCalculated(null);
    setIntake({ kind: "idle" });
    setFormError(null);
    setReport(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ── AI intake ──
  async function runIntake() {
    setIntake({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const data = (await res.json()) as { ok: true; lines: IntakeLine[]; notes: string } | { ok: false; error: string };
      if (!data.ok) throw new Error(data.error);
      const newInferred: InferredMap = {};
      const newLines = data.lines.map(({ inferred: inf, ...line }) => {
        newInferred[line.id] = inf;
        return line;
      });
      setLines(newLines);
      setInferred(newInferred);
      setCalculated(null); // user must review before we calculate
      setIntake({ kind: "success", notes: data.notes });
      requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "The AI couldn't read that.";
      setIntake({ kind: "error", message });
    }
  }

  // ── calculate ──
  function calculate() {
    if (!validation.success) {
      setFormError("Some values are out of range. Check the highlighted workload fields.");
      return;
    }
    setFormError(null);
    setCalculated(validation.data.lines);
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  // ── create the public report on demand (share or email) ──
  // Always saves exactly the workload that produced the results on screen.
  const ensureReport = useCallback(async () => {
    if (!calculated || !calculatedKey) throw new Error("Calculate your savings first.");
    if (report && report.key === calculatedKey) return report;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines: calculated }),
    });
    const data = (await res.json()) as { ok: boolean; id?: string; url?: string; error?: string };
    if (!data.ok || !data.id || !data.url) throw new Error(data.error ?? "Could not save the report.");
    const r = { id: data.id, url: data.url, key: calculatedKey };
    setReport(r);
    return r;
  }, [report, calculated, calculatedKey]);

  const inferredCount = Object.values(inferred).reduce((n, f) => n + f.length, 0);

  return (
    <div className="space-y-8">
      {/* Step 1: plain-English intake */}
      <section aria-labelledby="intake-heading" className="card p-5 sm:p-6">
        <h2 id="intake-heading" className="text-lg font-bold">
          1. Describe your workload <span className="font-normal text-slate-500">(optional, AI-assisted)</span>
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Don&apos;t know your token counts? Describe what you run and we&apos;ll fill in the form for you to check.
        </p>
        <label htmlFor="intake" className="sr-only">
          Describe your LLM workload
        </label>
        <textarea
          id="intake"
          className="field-input mt-3 min-h-[96px]"
          maxLength={LIMITS.maxIntakeChars}
          placeholder={EXAMPLE}
          value={description}
          suppressHydrationWarning
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={runIntake}
            suppressHydrationWarning
            disabled={intake.kind === "loading" || description.trim().length < 10}
          >
            {intake.kind === "loading" ? "Reading your description…" : "Fill the form for me"}
          </button>
          {!description ? (
            <button
              type="button"
              className="text-sm text-brand underline"
              suppressHydrationWarning
              onClick={() => setDescription(EXAMPLE)}
            >
              Use the example
            </button>
          ) : (
            <button
              type="button"
              className="text-sm text-slate-500 underline hover:text-slate-800"
              suppressHydrationWarning
              onClick={() => {
                setDescription("");
                setIntake({ kind: "idle" });
              }}
            >
              Clear
            </button>
          )}
          <span className="ml-auto text-xs text-slate-500">
            {description.length}/{LIMITS.maxIntakeChars}
          </span>
        </div>
        <div aria-live="polite">
          {intake.kind === "error" && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              {intake.message} No problem: fill in the form below manually. Everything else works the same.
            </p>
          )}
          {intake.kind === "success" && (
            <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
              Filled in {lines.length} workload{lines.length > 1 ? "s" : ""}.{" "}
              {inferredCount > 0 && <>Fields marked <strong>AI guess</strong> were estimated, so please check them. </>}
              {intake.notes}
            </p>
          )}
        </div>
      </section>

      {/* Step 2: structured form */}
      <section aria-labelledby="form-heading" ref={formRef} className="scroll-mt-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="form-heading" className="text-lg font-bold">
            2. Review your workloads
          </h2>
          <button
            type="button"
            className="text-sm text-slate-500 underline hover:text-slate-800"
            suppressHydrationWarning
            onClick={resetAll}
          >
            Reset form
          </button>
        </div>
        {lines.map((line, i) => (
          <WorkloadLineEditor
            key={line.id}
            line={line}
            index={i}
            inferred={inferred[line.id] ?? []}
            canRemove={lines.length > 1}
            onChange={(patch) => updateLine(line.id, patch)}
            onRemove={() => removeLine(line.id)}
          />
        ))}
        <div className="flex flex-wrap items-center gap-3">
          {lines.length < LIMITS.maxLines && (
            <button type="button" className="btn-secondary" suppressHydrationWarning onClick={addLine}>
              + Add another workload
            </button>
          )}
          <button type="button" className="text-sm text-slate-500 underline hover:text-slate-800" suppressHydrationWarning onClick={resetAll}>
            Start over
          </button>
          <button type="button" className="btn-primary ml-auto px-6 py-3 text-base" suppressHydrationWarning onClick={calculate}>
            {showResults ? "Recalculate" : "Show my savings"}
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-sm text-red-700">
            {formError}
          </p>
        )}
        {isStale && (
          <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            You changed some inputs. The report below still shows your previous numbers. Click{" "}
            <strong>Recalculate</strong> to update it.
          </p>
        )}
      </section>

      {/* Step 3: results */}
      <div ref={resultsRef} className="scroll-mt-4">
        {result && (
          <Results result={result} lines={calculated ?? undefined}>
            <LeadCapture key={result.verdict} verdict={result.verdict} getReportId={async () => (await ensureReport()).id} />
            <ShareBar
              key={calculatedKey ?? "none"}
              annualSavings={result.totals.annualSavings}
              getUrl={async () => (await ensureReport()).url}
            />
          </Results>
        )}
      </div>
    </div>
  );
}
