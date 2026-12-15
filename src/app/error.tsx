"use client";

import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-[16px] border border-danger/25 bg-danger/10 text-[#ffb2be]">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#ff9baa]">Something went wrong</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">This page could not be loaded</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The server returned an error while building this page. No payment or wallet change is made by a page error. Try again, or go back to a safe page.
      </p>
      {error.digest ? <p className="mt-3 font-mono text-xs text-muted">Reference: {error.digest}</p> : null}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={() => reset()} className="btn btn-primary">
          <RotateCcw className="size-4" aria-hidden="true" /> Try again
        </button>
        <Link href="/" className="btn btn-secondary">
          <Home className="size-4" aria-hidden="true" /> Back to home
        </Link>
      </div>
    </div>
  );
}
