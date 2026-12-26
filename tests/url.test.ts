import { describe, expect, it } from "vitest";
import { buildReportUrl, resolveOrigin } from "../src/lib/url";

function makeHeaders(map: Record<string, string>) {
  const lower = Object.fromEntries(Object.entries(map).map(([k, v]) => [k.toLowerCase(), v]));
  return { get: (name: string) => lower[name.toLowerCase()] ?? null };
}

describe("share URL builder", () => {
  it("uses NEXT_PUBLIC_SITE_URL when set (stripping trailing slash)", () => {
    const url = buildReportUrl(
      "abc12345",
      makeHeaders({ host: "llm-cost-optimizer-brown.vercel.app", "x-forwarded-proto": "https" }),
      { NEXT_PUBLIC_SITE_URL: "https://tokentrim.example.com/", NODE_ENV: "production" },
    );
    expect(url).toBe("https://tokentrim.example.com/r/abc12345");
  });

  it("falls back to x-forwarded-proto and host headers when NEXT_PUBLIC_SITE_URL is missing", () => {
    const url = buildReportUrl(
      "rep_99",
      makeHeaders({ host: "llm-cost-optimizer-brown.vercel.app", "x-forwarded-proto": "https" }),
      { NODE_ENV: "production" },
    );
    expect(url).toBe("https://llm-cost-optimizer-brown.vercel.app/r/rep_99");
  });

  it("prefers x-forwarded-host when present and handles comma-separated proxy headers", () => {
    const url = buildReportUrl(
      "rep_100",
      makeHeaders({
        "x-forwarded-host": "llm-cost-optimizer-brown.vercel.app, internal.vercel.local",
        "x-forwarded-proto": "https, http",
        host: "internal.vercel.local",
      }),
      { NODE_ENV: "production" },
    );
    expect(url).toBe("https://llm-cost-optimizer-brown.vercel.app/r/rep_100");
  });

  it("never returns a localhost URL when the incoming request came from a non-localhost host", () => {
    const url = buildReportUrl(
      "rep_prod",
      makeHeaders({ host: "llm-cost-optimizer-brown.vercel.app", "x-forwarded-proto": "https" }),
      { NEXT_PUBLIC_SITE_URL: "http://localhost:3000", NODE_ENV: "production" },
    );
    expect(url).toBe("https://llm-cost-optimizer-brown.vercel.app/r/rep_prod");
    expect(url).not.toContain("localhost");
  });

  it("uses http://localhost:3000 in development when no env var or headers are provided", () => {
    const url = buildReportUrl("dev_1", undefined, { NODE_ENV: "development" });
    expect(url).toBe("http://localhost:3000/r/dev_1");
  });

  it("allows localhost when the request itself came from localhost", () => {
    const url = buildReportUrl(
      "local_1",
      makeHeaders({ host: "localhost:3000", "x-forwarded-proto": "http" }),
      { NODE_ENV: "development" },
    );
    expect(url).toBe("http://localhost:3000/r/local_1");
  });

  it("throws in production instead of silently returning localhost when both env and host are missing", () => {
    expect(() => resolveOrigin(undefined, { NODE_ENV: "production" })).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});
