import { NextResponse } from "next/server";
import { leadSchema } from "@/lib/schema";
import { getStore } from "@/lib/server/store";
import { checkRateLimit, LIMITS_BY_ROUTE } from "@/lib/server/ratelimit";
import { sendReportEmail } from "@/lib/server/email";
import { buildReportUrl } from "@/lib/url";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const parsed = leadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }
  const { website, ...lead } = parsed.data;
  // Honeypot filled → pretend success, store nothing.
  if (website) return NextResponse.json({ ok: true });

  if (!(await checkRateLimit(req, LIMITS_BY_ROUTE.lead))) {
    return NextResponse.json({ ok: false, error: "Too many submissions. Try again later." }, { status: 429 });
  }

  const store = getStore();
  const report = await store.getReport(lead.reportId).catch(() => null);
  if (!report) return NextResponse.json({ ok: false, error: "Report not found." }, { status: 404 });

  try {
    await store.saveLead(lead);
  } catch (err) {
    console.error("[leads] save failed", err);
    return NextResponse.json({ ok: false, error: "Could not save your details." }, { status: 500 });
  }

  const emailed = await sendReportEmail({
    to: lead.email,
    reportUrl: buildReportUrl(lead.reportId, req.headers),
    monthlySavings: report.result.totals.monthlySavings,
    kind: lead.kind,
  });
  return NextResponse.json({ ok: true, emailed });
}
