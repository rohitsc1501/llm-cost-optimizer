import { NextResponse } from "next/server";
import { z } from "zod";
import { LIMITS } from "@/lib/schema";
import { runIntake } from "@/lib/server/llm";
import { checkRateLimit, LIMITS_BY_ROUTE } from "@/lib/server/ratelimit";

export const runtime = "nodejs";

const bodySchema = z.object({ description: z.string().trim().min(10).max(LIMITS.maxIntakeChars) });

export async function POST(req: Request) {
  // Reject oversized bodies before parsing.
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > LIMITS.maxIntakeChars * 4) {
    return NextResponse.json({ ok: false, error: "Description is too long." }, { status: 413 });
  }

  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { ok: false, error: `Please describe your workload in 10–${LIMITS.maxIntakeChars} characters.` },
      { status: 400 },
    );
  }

  if (!(await checkRateLimit(req, LIMITS_BY_ROUTE.intake))) {
    return NextResponse.json(
      { ok: false, error: "Too many AI requests from your network. Use the manual form, or try again in a minute." },
      { status: 429 },
    );
  }

  const result = await runIntake(body.data.description);
  // Failures return 200 with ok:false so the client can show a friendly message and fall back.
  return NextResponse.json(result);
}
