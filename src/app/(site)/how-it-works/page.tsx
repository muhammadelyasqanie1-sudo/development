import type { Metadata } from "next";
import { ArrowRight, CreditCard, Globe2, KeyRound, MousePointerClick, ShieldCheck, Timer, Wallet } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/providers";

export const metadata: Metadata = {
  title: "How It Works",
  description: "See how Vantel handles search, payment, provider fulfilment, number access, and refunds step by step.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  {
    icon: Globe2,
    title: "1. Select a country",
    text: "Open the marketplace or a country page. Countries without verified stock are clearly marked, so you never mistake a catalog entry for an available number.",
    detail: "Tip: use the availability filter to hide sold-out offers, or include them to see the full catalog.",
  },
  {
    icon: MousePointerClick,
    title: "2. Choose a service and number type",
    text: "Service names are use-case categories. Pick temporary or rental and review the duration, price, limitations, and terms on the offer page.",
    detail: "Acceptance by third-party services is not guaranteed. Read the limitations before you pay.",
  },
  {
    icon: CreditCard,
    title: "3. Complete payment",
    text: "Add funds to your USD wallet through Stripe Checkout when configured. Then confirm the order. The price is debited from your wallet only after you confirm.",
    detail: "Stripe confirms the payment on the server. A redirect or browser message alone never credits your wallet.",
  },
  {
    icon: KeyRound,
    title: "4. Access your order",
    text: "Your order page shows the real status. When a number is active, only you can see the full number and inbound messages. A timer shows when the rental ends.",
    detail: "If the provider cannot supply a number, the order fails and the full amount returns to your wallet automatically.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">How it works</span>
          <h1 className="section-title mt-5 text-ink">From search to number, with no mystery steps</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            Vantel separates the wallet, the order, and the provider reservation. That design makes failures visible and keeps every balance change auditable.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {steps.map((step, index) => (
            <Reveal key={step.title} delay={index * 0.06}>
              <section className="card h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-[13px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
                    <step.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-4xl font-semibold tracking-tight text-white/[0.07]">0{index + 1}</span>
                </div>
                <h2 className="mt-5 text-lg font-semibold tracking-tight text-ink">{step.title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{step.text}</p>
                <p className="mt-4 rounded-[12px] border border-line bg-white/[0.025] p-3.5 text-xs leading-relaxed text-[#aab4cb]">{step.detail}</p>
              </section>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="card p-5">
              <Timer className="size-5 text-accent-2" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">Real order states</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Processing, Waiting for provider, Active, Completed, Expired, Cancelled, Failed, Refund pending, and Refunded. Each change is written to the order history.
              </p>
            </div>
            <div className="card p-5">
              <Wallet className="size-5 text-accent-2" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">A ledger, not a number in a box</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Every wallet credit and debit has a unique reference, direction, amount, and balance after. Duplicate confirmations cannot credit twice.
              </p>
            </div>
            <div className="card p-5">
              <ShieldCheck className="size-5 text-accent-2" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-semibold text-ink">Privacy for your number and messages</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                The full number is shown only to the order owner. Message bodies are encrypted at rest and removed after the order expires. Staff views mask the number and never show OTP codes.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="card-premium mt-10 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-ink">Ready to see what is available?</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">The marketplace shows live verified offers, or an honest empty state when no stock exists.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link href="/marketplace" className="btn btn-primary">Explore numbers <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></Link>
              <Link href="/faq" className="btn btn-secondary">Read FAQ</Link>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
