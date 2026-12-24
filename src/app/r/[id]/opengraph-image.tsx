import { ImageResponse } from "next/og";
import { getStore } from "@/lib/server/store";
import { formatPct, formatUsdCompact } from "@/lib/format";

export const runtime = "nodejs";
export const alt = "TokenTrim LLM Cost Savings Report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getStore().getReport(id).catch(() => null);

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
            {isEfficient ? "Stack verdict" : "Potential annual savings"}
          </div>
          <div style={{ fontSize: isEfficient ? 68 : 96, fontWeight: 900, lineHeight: 1.05, marginTop: 12 }}>
            {isEfficient ? "Already efficient!" : `${formatUsdCompact(t.annualSavings)}/year`}
          </div>
          <div style={{ fontSize: 30, color: "#e2e8f0", marginTop: 16 }}>
            {`${formatUsdCompact(t.currentMonthly)}/mo today to ${formatUsdCompact(t.optimisedMonthly)}/mo optimised (${formatPct(t.savingsPct)} less)`}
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
