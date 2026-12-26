import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { calculateReport } from "@/lib/engine";
import { workloadSchema } from "@/lib/schema";
import { getStore, isPersistentStoreConfigured } from "@/lib/server/store";
import { checkRateLimit, LIMITS_BY_ROUTE } from "@/lib/server/ratelimit";
import { buildReportUrl } from "@/lib/url";

export const runtime = "nodejs";

function newReportId(): string {
  return randomBytes(8).toString("base64url"); // 11 chars, ~64 bits
}

export async function POST(req: Request) {
  const parsed = workloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid workload." }, { status: 400 });
  }
  if (!(await checkRateLimit(req, LIMITS_BY_ROUTE.report))) {
    return NextResponse.json({ ok: false, error: "Too many reports. Try again later." }, { status: 429 });
  }

  // Never hand back a broken share link when production has no persistent database configured.
  if (process.env.NODE_ENV === "production" && !isPersistentStoreConfigured()) {
    console.error("[reports] cannot create shareable report in production without SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
    return NextResponse.json(
      { ok: false, error: "Report sharing is currently unavailable because persistent storage is not configured." },
      { status: 503 },
    );
  }

  // Recompute on the server: never trust numbers computed in the browser.
  const result = calculateReport(parsed.data.lines);
  const id = newReportId();
  let url: string;
  try {
    url = buildReportUrl(id, req.headers);
    await getStore().saveReport({ id, createdAt: new Date().toISOString(), lines: parsed.data.lines, result });
  } catch (err) {
    console.error("[reports] save failed", err);
    return NextResponse.json({ ok: false, error: "Could not save the report." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id, url });
}
