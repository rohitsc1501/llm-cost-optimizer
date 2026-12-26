/**
 * Share URL and request-origin resolution.
 *
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL when set (unless it points to localhost while the incoming
 *     request came from a non-localhost host).
 *  2. Incoming request's origin from x-forwarded-proto + (x-forwarded-host | host).
 *  3. http://localhost:3000 in non-production environments.
 *
 * Never returns a localhost URL when the incoming request did not come from localhost.
 */

export interface HeaderSource {
  get(name: string): string | null;
}

export interface OriginEnv {
  NEXT_PUBLIC_SITE_URL?: string;
  NODE_ENV?: string;
}

function firstHeaderValue(value: string | null | undefined): string {
  if (!value) return "";
  return value.split(",")[0]?.trim() ?? "";
}

function isLocalHost(hostOrUrl: string): boolean {
  const lower = hostOrUrl.toLowerCase();
  return (
    lower.includes("localhost") ||
    lower.includes("127.0.0.1") ||
    lower.includes("[::1]") ||
    lower.startsWith("0.0.0.0")
  );
}

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export function resolveOrigin(headers?: HeaderSource | null, env: OriginEnv = process.env): string {
  const host = firstHeaderValue(headers?.get("x-forwarded-host")) || firstHeaderValue(headers?.get("host"));
  const protoHeader = firstHeaderValue(headers?.get("x-forwarded-proto")).toLowerCase();
  const requestIsLocal = host ? isLocalHost(host) : false;

  const envUrl = env.NEXT_PUBLIC_SITE_URL ? normalizeOrigin(env.NEXT_PUBLIC_SITE_URL) : "";
  if (envUrl) {
    // Respect NEXT_PUBLIC_SITE_URL, except never leak a localhost env URL onto a non-localhost request.
    if (!host || requestIsLocal || !isLocalHost(envUrl)) {
      return envUrl;
    }
  }

  if (host) {
    const proto = protoHeader === "http" || protoHeader === "https" ? protoHeader : requestIsLocal ? "http" : "https";
    return `${proto}://${host}`;
  }

  if (env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  throw new Error("Cannot determine public site URL: set NEXT_PUBLIC_SITE_URL or forward Host headers.");
}

export function buildReportUrl(id: string, headers?: HeaderSource | null, env: OriginEnv = process.env): string {
  return `${resolveOrigin(headers, env)}/r/${id}`;
}
