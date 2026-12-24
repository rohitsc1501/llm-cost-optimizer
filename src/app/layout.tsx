import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { siteUrl } from "@/lib/format";

const title = "TokenTrim — find out what your LLM bill should be";
const description =
  "Describe your LLM workload in plain English. Get a model-by-model cost breakdown, the pricing levers you're missing, and your monthly savings. Free, no login.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "TokenTrim" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3" aria-label="Main">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold text-ink">
              <span aria-hidden className="grid h-7 w-7 place-items-center rounded-md bg-brand text-sm text-white">
                ✂
              </span>
              TokenTrim
            </Link>
            <span className="text-xs text-slate-600">Free · no login · by Meterline</span>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-6 text-xs text-slate-600">
            Estimates use public list prices. Not affiliated with any model provider. Meterline is a fictional
            company created for an assignment.
          </div>
        </footer>
      </body>
    </html>
  );
}
