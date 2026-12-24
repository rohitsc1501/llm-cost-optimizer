import "server-only";
import { formatUsd } from "../format";

interface ReportEmail {
  to: string;
  reportUrl: string;
  monthlySavings: number;
  kind: "report" | "price_alert" | "call";
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Sends via Resend's REST API. Without RESEND_API_KEY it logs instead (dev). Never throws. */
export async function sendReportEmail(e: ReportEmail): Promise<boolean> {
  const subject =
    e.kind === "price_alert"
      ? "You're on the list: we'll email you when prices drop"
      : `Your LLM cost report: ${formatUsd(e.monthlySavings)}/month in potential savings`;
  const intro =
    e.kind === "price_alert"
      ? "Your setup already looks efficient. We'll re-run your report and email you when a provider changes prices for your stack."
      : e.kind === "call"
        ? "Thanks for requesting a call. The Meterline team will reply within one business day. Your report is below."
        : "Here's the link to your report. It reflects list prices on the day it was generated.";
  const url = escapeHtml(e.reportUrl);
  const html = `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#0b1220">
  <h2 style="color:#0f766e">TokenTrim</h2>
  <p>${intro}</p>
  <p><a href="${url}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open your report</a></p>
  <p style="font-size:12px;color:#64748b">You received this because you requested it on TokenTrim. We only email you about this report.</p>
</div>`;

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] to=${e.to} subject="${subject}" url=${e.reportUrl}`);
    return true;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "TokenTrim <onboarding@resend.dev>",
        to: [e.to],
        subject,
        html,
      }),
    });
    if (!res.ok) console.error("[email] resend error", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}
