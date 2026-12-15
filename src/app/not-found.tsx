import type { Metadata } from "next";
import { ArrowRight, Compass, Home } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[#080b14]">
      <div className="pointer-events-none absolute -start-24 -top-24 size-[26rem] rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 -end-20 size-[26rem] rounded-full bg-accent-2/15 blur-3xl" aria-hidden="true" />
      <header className="container-page relative flex h-[4.25rem] items-center">
        <Logo />
      </header>
      <main className="container-page relative flex flex-1 flex-col items-center justify-center py-16 text-center">
        <span className="grid size-14 place-items-center rounded-[16px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
          <Compass className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-accent-2">Error 404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">This page could not be found</h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
          The link may be broken, or the page may have been moved. Nothing was charged and your account is unchanged.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn btn-primary">
            <Home className="size-4" aria-hidden="true" /> Back to home
          </Link>
          <Link href="/marketplace" className="btn btn-secondary">
            Browse marketplace <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <p className="mt-6 text-xs text-muted">
          Looking for an order? <Link href="/dashboard/orders" className="text-accent-2 hover:underline">Open your orders</Link> after signing in.
        </p>
      </main>
    </div>
  );
}
