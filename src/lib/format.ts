export function formatUsd(n: number, opts: { cents?: boolean } = {}): string {
  const abs = Math.abs(n);
  const cents = opts.cents ?? abs < 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(n);
}

/** Compact form for headlines and OG images: $12.3k, $1.2M */
export function formatUsdCompact(n: number): string {
  if (Math.abs(n) < 1000) return formatUsd(n, { cents: false });
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function formatInt(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

export function formatPct(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
