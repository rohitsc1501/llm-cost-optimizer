import { ImageResponse } from "next/og";
import type { LeverBreakdown, LeverKey } from "@/lib/engine";
import { getStore } from "@/lib/server/store";
import { formatPct, formatUsd, formatUsdCompact } from "@/lib/format";

export const runtime = "nodejs";
export const alt = "TokenTrim LLM Cost Savings Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LEVER_NAMES: Record<LeverKey, string> = {
  downgrade: "Model downgrade",
  routing: "Smart routing",
  caching: "Prompt caching",
  batch: "Batch API",
};

function biggestLever(levers: LeverBreakdown): { label: string; amount: number } | null {
  const entries = (Object.keys(LEVER_NAMES) as LeverKey[]).map((key) => ({
    label: LEVER_NAMES[key],
    amount: levers[key],
  }));
  entries.sort((a, b) => b.amount - a.amount);
  const top = entries[0];
  return top && top.amount > 0 ? top : null;
}

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getStore().getReport(id).catch((err) => {
    console.error(`[og] failed to load report ${id}`, err);
    return null;
  });

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            background: "linear-gradient(135deg, #0b1220 0%, #115e59 100%)",
            color: "#ffffff",
            fontFamily: "system-ui, sans-serif",
            padding: "60px",
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 700, opacity: 0.9 }}>TokenTrim</div>
          <div style={{ fontSize: 56, fontWeight: 800, marginTop: 20 }}>Find out what your LLM bill should be</div>
        </div>
      ),
      size,
    );
  }

  const t = report.result.totals;
  const isEfficient = report.result.verdict === "efficient";
  const top = biggestLever(t.levers);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0b1220 0%, #0f766e 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
          padding: "56px 64px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "#14b8a6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: 900,
              }}
            >
              TT
            </div>
            <div style={{ fontSize: 32, fontWeight: 800 }}>TokenTrim</div>
          </div>
          <div style={{ fontSize: 22, color: "#ccfbf1" }}>LLM Cost Report | by Meterline</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 26, color: "#99f6e4", fontWeight: 600, textTransform: "uppercase", letterSpacing: 2 }}>
            {isEfficient ? "Stack verdict" : "Potential monthly savings"}
          </div>
          <div style={{ fontSize: isEfficient ? 68 : 92, fontWeight: 900, lineHeight: 1.05, marginTop: 12 }}>
            {isEfficient ? "Already efficient!" : `${formatUsd(t.monthlySavings)}/mo`}
          </div>
          <div style={{ fontSize: 30, color: "#e2e8f0", marginTop: 16 }}>
            {`Monthly spend: ${formatUsdCompact(t.currentMonthly)}/mo today to ${formatUsd(t.optimisedMonthly)}/mo optimised (${formatPct(t.savingsPct)} less)`}
          </div>
          <div style={{ fontSize: 24, color: "#99f6e4", marginTop: 12 }}>
            {top
              ? `Biggest lever: ${top.label} (${formatUsd(top.amount)}/mo) | ${formatUsdCompact(t.annualSavings)}/yr`
              : `${formatUsdCompact(t.annualSavings)}/yr potential savings`}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, color: "#cbd5e1" }}>
          <div>{`${report.lines.length} workload${report.lines.length === 1 ? "" : "s"} analyzed`}</div>
          <div>tokentrim | free, no login</div>
        </div>
      </div>
    ),
    size,
  );
}
