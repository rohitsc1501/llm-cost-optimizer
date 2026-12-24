import { ASSUMPTIONS, type LineResult, type ReportResult } from "@/lib/engine";
import { getModel, PRICES_CHECKED_ON, PROVIDERS } from "@/lib/models";
import { formatInt, formatPct, formatUsd, formatUsdCompact } from "@/lib/format";
import { TASK_LABEL, type WorkloadLine } from "@/lib/schema";
import { LeverChart } from "./LeverChart";

function Stat({ label, value, accent, sub }: { label: string; value: string; accent?: boolean; sub?: string }) {
  return (
    <div
      className={
        accent
          ? "rounded-2xl border border-brand bg-brand p-5 text-white shadow-sm"
          : "card p-5"
      }
    >
      <p className={`text-xs font-semibold uppercase tracking-wide ${accent ? "text-teal-50" : "text-slate-500"}`}>
        {label}
      </p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums sm:text-4xl">{value}</p>
      {sub && <p className={`mt-1 text-sm ${accent ? "text-teal-50" : "text-slate-500"}`}>{sub}</p>}
    </div>
  );
}

function LineCard({ r, line }: { r: LineResult; line?: WorkloadLine }) {
  const current = getModel(r.currentModelId);
  const rec = getModel(r.recommendedModelId);
  const changed = current.id !== rec.id;
  return (
    <article className="card p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold">{r.label || current.name}</h3>
        {line && (
          <p className="text-xs text-slate-500">
            {TASK_LABEL[line.taskType]} · {formatInt(line.requestsPerMonth)} req/mo · {formatInt(line.inputTokens)} in /{" "}
            {formatInt(line.outputTokens)} out
          </p>
        )}
      </header>

      <div className="mt-4 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
        <div>
          <p className="text-xs text-slate-500">Today</p>
          <p className="font-semibold">{current.name}</p>
          <p className="tabular-nums text-slate-700">{formatUsd(r.currentMonthly)}/mo</p>
        </div>
        <span aria-hidden className="hidden text-2xl text-slate-300 sm:block">
          →
        </span>
        <div>
          <p className="text-xs text-slate-500">Recommended</p>
          <p className="font-semibold">
            {changed ? rec.name : `Keep ${rec.name}`}
            {r.routing && (
              <span className="font-normal text-slate-600">
                {" "}
                + {formatPct(r.routing.share)} to {getModel(r.routing.modelId).name}
              </span>
            )}
          </p>
          <p className="tabular-nums text-slate-700">{formatUsd(r.optimisedMonthly)}/mo</p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right">
          <p className="text-xs text-emerald-800">Saves</p>
          <p className="text-xl font-extrabold tabular-nums text-emerald-700">{formatUsd(r.savings)}/mo</p>
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-700">{r.reason}</p>

      {r.options.length > 0 && (
        <details className="mt-4 group">
          <summary className="cursor-pointer text-sm font-semibold text-brand">
            Compare the top {r.options.length} options that meet your quality bar
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <caption className="sr-only">Cheapest eligible models for {r.label || current.name}</caption>
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th scope="col" className="py-2 pr-3">Model</th>
                  <th scope="col" className="py-2 pr-3">List cost / mo</th>
                  <th scope="col" className="py-2 pr-3">Quality tier</th>
                  <th scope="col" className="py-2">Trade-off</th>
                </tr>
              </thead>
              <tbody>
                {r.options.map((o) => {
                  const m = getModel(o.modelId);
                  return (
                    <tr key={o.modelId} className="border-t border-slate-100">
                      <td className="py-2 pr-3 font-medium">
                        {m.name}
                        <span className="block text-xs font-normal text-slate-500">{PROVIDERS[m.provider].name}</span>
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{formatUsd(o.monthlyCost)}</td>
                      <td className="py-2 pr-3">{o.tierLabel}</td>
                      <td className="py-2 text-slate-600">{o.tradeoff}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">
              List cost before caching, batch, or routing. Tiers are per task type, see MODEL_TIERS.md for sources.
            </p>
          </div>
        </details>
      )}
    </article>
  );
}

interface ResultsProps {
  result: ReportResult;
  lines?: WorkloadLine[];
  /** Slot rendered under the headline: CTA / lead capture / share buttons. */
  children?: React.ReactNode;
}

export function Results({ result, lines, children }: ResultsProps) {
  const t = result.totals;
  const lineById = new Map(lines?.map((l) => [l.id, l]));

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <h2 id="results-heading" className="text-2xl font-extrabold">
        Your LLM cost report
      </h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="You spend today" value={`${formatUsdCompact(t.currentMonthly)}/mo`} />
        <Stat
          label="Optimised spend"
          value={`${formatUsd(t.optimisedMonthly)}/mo`}
        />
        <Stat
          label="Annual savings"
          value={formatUsdCompact(t.annualSavings)}
          sub={`${formatPct(t.savingsPct)} less · ${formatUsd(t.monthlySavings)}/mo`}
          accent
        />
      </div>

      {result.verdict === "efficient" && (
        <div className="card border-emerald-200 bg-emerald-50 p-5" role="status">
          <p className="font-bold text-emerald-900">Good news: your setup is already efficient.</p>
          <p className="mt-1 text-sm text-emerald-900">
            We found less than {formatUsd(ASSUMPTIONS.efficientThresholdUsd, { cents: false })}/month of realistic
            savings, and we won&apos;t invent more. Prices change often, so we can tell you when they drop for your stack.
          </p>
        </div>
      )}

      {result.verdict === "big" && (
        <div className="card border-brand bg-gradient-to-br from-teal-700 to-teal-900 p-6 text-white">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-100">There&apos;s more on the table</p>
          <p className="mt-1 text-2xl font-extrabold">
            Meterline could cut another {formatUsd(t.meterlineExtraMonthly, { cents: false })}/month
          </p>
          <p className="mt-2 text-sm text-teal-50">
            Meterline&apos;s committed-use capacity is about 20% below list price (our assumption), and its gateway routes
            each request to the cheapest model that can handle it, so you get these savings without rebuilding your
            stack. Optimised + Meterline: {formatUsd(t.withMeterlineMonthly, { cents: false })}/month.
          </p>
        </div>
      )}

      {children}

      <div className="card p-5">
        <LeverChart levers={t.levers} meterlineExtra={t.meterlineExtraMonthly} />
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-bold">Line by line</h3>
        {result.lines.map((r) => (
          <LineCard key={r.lineId} r={r} line={lineById.get(r.lineId)} />
        ))}
      </div>

      <details className="card p-5 text-sm text-slate-700">
        <summary className="cursor-pointer font-semibold">How we calculated this</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>List prices per 1M tokens from each provider&apos;s official pricing page (checked: {PRICES_CHECKED_ON}).</li>
          <li>We assume you use no caching or batch today. If you already do, your real saving is lower.</li>
          <li>
            Levers apply in order: downgrade → routing → caching → batch. Each is priced on the output of the previous
            step, so nothing is counted twice.
          </li>
          <li>
            Caching assumes {formatPct(ASSUMPTIONS.cacheHitRate)} of prefix tokens hit the cache; the rest pay the
            cache-write price.
          </li>
          <li>
            Routing sends a conservative share of easy requests to the provider&apos;s smallest model (chat/RAG 30%,
            summarisation 20%, code 15%, agentic 10%).
          </li>
          <li>Batch and caching discounts are not stacked on the same request; we use whichever is cheaper.</li>
          <li>Meterline&apos;s committed-capacity discount is assumed to be a flat 20% off list price.</li>
        </ul>
      </details>
    </section>
  );
}
