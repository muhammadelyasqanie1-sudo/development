import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles, Zap } from "lucide-react";
import { useAuth } from "@/components/providers";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const highlights = [
  { label: "Instant delivery", value: "Under 60s" },
  { label: "Uptime", value: "99.9%" },
  { label: "Support", value: "24/7" },
];

export function Hero() {
  const { user } = useAuth();
  const primaryHref = user ? "/dashboard/services" : "/signup";
  const primaryLabel = user ? "Browse services" : "Get started";

  return (
    <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-[#0b1020] via-[#070a14] to-[#070a14]">
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(ellipse 80% 60% at 50% -20%, rgba(108,123,255,0.35), transparent 70%), radial-gradient(ellipse 60% 40% at 80% 10%, rgba(125,211,252,0.18), transparent 60%)" }} />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="badge badge-accent inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5" aria-hidden="true" /> {SITE.name} · digital services
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Buy digital services
              <span className="block bg-gradient-to-r from-[#b9b3ff] via-[#7dd3fc] to-[#b9b3ff] bg-clip-text text-transparent">faster than ever.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              {SITE.description} Top up, subscribe, and manage everything from one dashboard — with instant delivery, transparent pricing, and 24/7 support.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={primaryHref} className="btn btn-primary btn-lg">
                {primaryLabel} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              <Link href="/services" className="btn btn-secondary btn-lg">
                View services <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </div>
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-6 sm:max-w-md">
              {highlights.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-muted">{item.label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative hidden lg:block">
            <div className="card relative overflow-hidden p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">Live balance</p>
                  <p className="mt-1 text-2xl font-bold text-ink">$1,248.50</p>
                </div>
                <span className="badge badge-success">+12.4%</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[12px] border border-line bg-white/[0.03] p-3">
                  <p className="text-xs text-muted">Orders today</p>
                  <p className="mt-1 text-lg font-semibold text-ink">42</p>
                </div>
                <div className="rounded-[12px] border border-line bg-white/[0.03] p-3">
                  <p className="text-xs text-muted">Avg. delivery</p>
                  <p className="mt-1 text-lg font-semibold text-ink">48s</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-line bg-white/[0.03] p-3 text-xs text-muted">
                <Zap className="size-4 text-accent-2" aria-hidden="true" />
                <span>Instant delivery on every order</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
