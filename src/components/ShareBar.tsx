"use client";

import { useState } from "react";
import { formatUsdCompact } from "@/lib/format";

interface Props {
  annualSavings: number;
  /** Either a known URL (public page) or a function that creates the report on demand. */
  url?: string;
  getUrl?: () => Promise<string>;
}

export function ShareBar({ annualSavings, url, getUrl }: Props) {
  const [link, setLink] = useState<string | null>(url ?? null);
  const [state, setState] = useState<"idle" | "loading" | "copied" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const text =
    annualSavings >= 50
      ? `TokenTrim says we could save ${formatUsdCompact(annualSavings)}/year on our LLM bill. Check yours:`
      : "Ran our LLM stack through TokenTrim and turns out we're already efficient. Check yours:";

  async function resolve(): Promise<string> {
    if (link) return link;
    if (!getUrl) throw new Error("no url");
    const u = await getUrl();
    setLink(u);
    return u;
  }

  async function copy() {
    setState("loading");
    setErrorMessage(null);
    try {
      const u = await resolve();
      await navigator.clipboard.writeText(u);
      setState("copied");
      setTimeout(() => setState("idle"), 2500);
    } catch (err) {
      setErrorMessage(err instanceof Error && err.message ? err.message : null);
      setState("error");
    }
  }

  async function openShare(kind: "x" | "linkedin") {
    // Open the window synchronously (popup blockers), then point it at the share URL.
    const win = window.open("about:blank", "_blank", "noopener,noreferrer,width=600,height=500");
    setErrorMessage(null);
    try {
      const u = await resolve();
      const target =
        kind === "x"
          ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(u)}`
          : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`;
      if (win) win.location.href = target;
      else window.open(target, "_blank", "noopener,noreferrer");
    } catch (err) {
      win?.close();
      setErrorMessage(err instanceof Error && err.message ? err.message : null);
      setState("error");
    }
  }

  return (
    <div className="card flex flex-wrap items-center gap-3 p-4">
      <p className="mr-auto text-sm font-semibold">Share this report</p>
      <button type="button" className="btn-secondary" onClick={copy} disabled={state === "loading"}>
        {state === "copied" ? "Link copied ✓" : state === "loading" ? "Creating link…" : "Copy link"}
      </button>
      <button type="button" className="btn-secondary" onClick={() => openShare("x")}>
        Post on X
      </button>
      <button type="button" className="btn-secondary" onClick={() => openShare("linkedin")}>
        LinkedIn
      </button>
      {link && (
        <a href={link} className="w-full truncate text-xs text-brand underline" target="_blank" rel="noreferrer">
          {link}
        </a>
      )}
      <span role="status" className="sr-only">
        {state === "copied" ? "Link copied to clipboard" : state === "error" ? "Could not create link" : ""}
      </span>
      {state === "error" && (
        <p className="w-full text-sm text-red-700">
          {errorMessage ?? "Couldn\u2019t create a share link. Try again."}
        </p>
      )}
    </div>
  );
}
