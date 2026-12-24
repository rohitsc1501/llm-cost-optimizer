import type { LeverBreakdown, LeverKey } from "@/lib/engine";
import { formatUsd } from "@/lib/format";

const LEVERS: { key: LeverKey; label: string; color: string }[] = [
  { key: "downgrade", label: "Model downgrade", color: "bg-teal-600" },
  { key: "routing", label: "Routing easy requests", color: "bg-sky-500" },
  { key: "caching", label: "Prompt caching", color: "bg-violet-500" },
  { key: "batch", label: "Batch API", color: "bg-amber-500" },
];

/** Horizontal bar chart in plain HTML/CSS: zero JS, accessible, fast on mobile. */
export function LeverChart({ levers, meterlineExtra }: { levers: LeverBreakdown; meterlineExtra: number }) {
  const rows = [
    ...LEVERS.map((l) => ({ ...l, value: levers[l.key] })),
    { key: "meterline", label: "Meterline committed capacity (20%)", color: "bg-slate-400", value: meterlineExtra },
  ];
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <figure>
      <figcaption className="mb-3 text-sm font-semibold text-slate-700">
        Monthly savings by lever <span className="font-normal text-slate-500">(applied in this order)</span>
      </figcaption>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.key}>
            <div className="mb-1 flex justify-between text-sm">
              <span className={r.key === "meterline" ? "text-slate-600" : ""}>{r.label}</span>
              <span className="font-semibold tabular-nums">{formatUsd(r.value)}</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div
                className={`h-full rounded-full ${r.color} ${r.key === "meterline" ? "opacity-70" : ""}`}
                style={{ width: `${Math.max((r.value / max) * 100, r.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        Each lever is priced on the result of the one before it, so the bars add up to your total saving with no
        double counting. Meterline&apos;s discount is shown separately and is not in the &quot;optimised&quot; total.
      </p>
    </figure>
  );
}
