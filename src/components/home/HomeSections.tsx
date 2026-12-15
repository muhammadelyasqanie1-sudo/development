"use client";

import { ArrowRight, CheckCircle2, Package, ShieldCheck, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/providers";
import { useI18n } from "@/lib/i18n";
import { SITE } from "@/lib/site";

const features = [
  { icon: Zap, title: "Instant delivery", description: "Most orders complete in under 60 seconds, automated end to end." },
  { icon: ShieldCheck, title: "Secure checkout", description: "Encrypted payments, CSRF-protected actions, audit-logged changes." },
  { icon: Package, title: "Wide catalog", description: "Streaming, software, gaming, AI tools, and more — all in one place." },
  { icon: Sparkles, title: "Transparent pricing", description: "No hidden fees. What you see is what you pay, every time." },
];

const steps = [
  { n: "01", title: "Create an account", description: "Sign up in seconds with just your email." },
  { n: "02", title: "Top up your wallet", description: "Add funds securely with your preferred method." },
  { n: "03", title: "Pick a service", description: "Browse the catalog and choose what you need." },
  { n: "04", title: "Get it instantly", description: "Delivery happens automatically, often in seconds." },
];

export function HomeSections() {
  const { user } = useAuth();
  const { t } = useI18n();
  const ctaHref = user ? "/dashboard/services" : "/signup";

  return (
    <>
      <section className="border-b border-line bg-[#070a14]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Why choose {SITE.name}?</h2>
            <p className="mx-auto mt-3 max-w-2xl text-base text-muted">Everything you need to buy digital services, in one fast and secure place.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card p-5 transition hover:border-accent/40">
                  <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent/15 text-accent-2"><Icon className="size-5" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-[#080b14]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">How it works</h2>
              <p className="mt-3 max-w-xl text-base text-muted">Four simple steps from sign-up to delivery.</p>
              <ol className="mt-8 space-y-5">
                {steps.map((step) => (
                  <li key={step.n} className="flex gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-mono text-sm font-semibold text-accent-2">{step.n}</span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
                      <p className="mt-1 text-sm text-muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-ink">Ready to start?</h3>
              <p className="mt-2 text-sm text-muted">Join thousands of customers buying digital services with {SITE.name}.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={ctaHref} className="btn btn-primary">{t("cta.getStarted")}</Link>
                <Link href="/services" className="btn btn-secondary">Browse catalog</Link>
              </div>
              <ul className="mt-5 space-y-2 text-sm text-[#c3cbe0]">
                <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#7ee0a6]" aria-hidden="true" /> No subscription required</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#7ee0a6]" aria-hidden="true" /> Pay only for what you use</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="size-4 text-[#7ee0a6]" aria-hidden="true" /> Refunds on failed orders</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#070a14]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink">Start buying today</h2>
              <p className="mt-1 text-sm text-muted">Create your account and get instant access to the full catalog.</p>
            </div>
            <Link href={ctaHref} className="btn btn-primary btn-lg">{t("cta.getStarted")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
