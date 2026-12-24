"use client";

import { useState } from "react";
import type { Verdict } from "@/lib/engine";
import { SPEND_BANDS } from "@/lib/schema";

interface Props {
  verdict: Verdict;
  getReportId: () => Promise<string>;
}

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "done"; message: string } | { kind: "error"; message: string };

const COPY: Record<Verdict, { title: string; body: string; button: string; kind: "report" | "price_alert" | "call" }> = {
  big: {
    title: "Book a 20-minute savings call with Meterline",
    body: "We'll walk through this report and show what committed capacity plus routing would save you. We'll also email you the report link.",
    button: "Book my call",
    kind: "call",
  },
  moderate: {
    title: "Email me this report",
    body: "Get a link to this report so you can share it with your team. No spam: one email.",
    button: "Send me the report",
    kind: "report",
  },
  efficient: {
    title: "Tell me when prices drop for my stack",
    body: "We'll re-run this report when a provider changes prices and email you only if your savings change.",
    button: "Notify me",
    kind: "price_alert",
  },
};

export function LeadCapture({ verdict, getReportId }: Props) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const copy = COPY[verdict];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus({ kind: "sending" });
    try {
      const reportId = await getReportId();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: form.get("email"),
          company: form.get("company") || undefined,
          role: form.get("role") || undefined,
          spendBand: form.get("spendBand") || undefined,
          website: form.get("website") || "",
          kind: copy.kind,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? "Something went wrong.");
      setStatus({
        kind: "done",
        message:
          copy.kind === "call"
            ? "Thanks! Check your inbox: we've sent your report and the Meterline team will reply within one business day."
            : copy.kind === "price_alert"
              ? "You're on the list. We'll only email you if your savings change."
              : "Sent! Check your inbox for your report link.",
      });
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  if (status.kind === "done") {
    return (
      <div className="card border-emerald-200 bg-emerald-50 p-5 text-emerald-900" role="status">
        {status.message}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={`card p-5 ${verdict === "big" ? "border-2 border-brand" : ""}`} noValidate={false}>
      <h3 className="text-lg font-bold">{copy.title}</h3>
      <p className="mt-1 text-sm text-slate-600">{copy.body}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="field-label">
            Work email
          </label>
          <input id="lead-email" name="email" type="email" required autoComplete="email" className="field-input" maxLength={254} />
        </div>
        <div>
          <label htmlFor="lead-company" className="field-label">
            Company <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <input id="lead-company" name="company" autoComplete="organization" className="field-input" maxLength={100} />
        </div>
        <div>
          <label htmlFor="lead-role" className="field-label">
            Role <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <input id="lead-role" name="role" autoComplete="organization-title" className="field-input" maxLength={100} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-spend" className="field-label">
            Monthly LLM spend <span className="font-normal normal-case text-slate-400">(optional)</span>
          </label>
          <select id="lead-spend" name="spendBand" className="field-input" defaultValue="">
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((b) => (
              <option key={b} value={b}>
                ${b}
              </option>
            ))}
          </select>
        </div>
        {/* Honeypot: hidden from humans and screen readers */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input id="lead-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? "Sending…" : copy.button}
        </button>
        <p className="text-xs text-slate-500">Your email and company are never shown on the public report.</p>
      </div>
      {status.kind === "error" && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {status.message}
        </p>
      )}
    </form>
  );
}
