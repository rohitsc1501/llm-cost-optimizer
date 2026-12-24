import "server-only";
import { createHash } from "node:crypto";
import { getStore } from "./store";

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** We never store raw IPs — only a salted hash. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${process.env.IP_HASH_SALT ?? "dev-salt"}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

export interface Limit {
  name: string;
  max: number;
  windowMs: number;
}

export const LIMITS_BY_ROUTE = {
  intake: [
    { name: "intake-min", max: 5, windowMs: 60_000 },
    { name: "intake-day", max: 30, windowMs: 86_400_000 },
  ],
  report: [{ name: "report-hour", max: 30, windowMs: 3_600_000 }],
  lead: [{ name: "lead-hour", max: 5, windowMs: 3_600_000 }],
} satisfies Record<string, Limit[]>;

/** Returns true if the request is allowed. Fails open on storage errors (logged). */
export async function checkRateLimit(req: Request, limits: Limit[]): Promise<boolean> {
  const ipKey = hashIp(clientIp(req));
  try {
    for (const l of limits) {
      const n = await getStore().hit(`${l.name}:${ipKey}`, l.windowMs);
      if (n > l.max) return false;
    }
    return true;
  } catch (err) {
    console.error("[ratelimit] storage error, allowing request", err);
    return true;
  }
}
