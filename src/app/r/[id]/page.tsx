import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/server/store";
import { formatUsdCompact, siteUrl } from "@/lib/format";
import { Results } from "@/components/Results";
import { ShareBar } from "@/components/ShareBar";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const report = await getStore().getReport(id).catch(() => null);
  if (!report) {
    return { title: "Report not found — TokenTrim" };
  }
  const annual = report.result.totals.annualSavings;
  const title =
    annual >= 50
      ? `Potential savings: ${formatUsdCompact(annual)}/yr — TokenTrim`
      : "Already efficient LLM stack — TokenTrim";
  const description = `Current spend ${formatUsdCompact(report.result.totals.currentMonthly)}/mo → optimised ${formatUsdCompact(report.result.totals.optimisedMonthly)}/mo. See the model, caching, batch, and routing breakdown.`;
  const url = `${siteUrl()}/r/${id}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      type: "article",
      siteName: "TokenTrim",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({ params }: PageProps) {
  const { id } = await params;
  const report = await getStore().getReport(id).catch(() => null);
  if (!report) notFound();

  const url = `${siteUrl()}/r/${id}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Public report · generated {new Date(report.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Email and company details are never included in public reports.
          </p>
        </div>
        <Link href="/" className="btn-primary">
          Calculate your own savings
        </Link>
      </div>

      {/* Public view intentionally omits lead email/company and shows only models, volumes, and savings. */}
      <Results result={report.result} lines={report.lines}>
        <ShareBar annualSavings={report.result.totals.annualSavings} url={url} />
      </Results>

      <div className="mt-8 text-center">
        <Link href="/" className="btn-secondary">
          Run your own workload on TokenTrim →
        </Link>
      </div>
    </div>
  );
}
