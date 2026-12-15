import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Clock3, CreditCard, FileText, ReceiptText, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/providers";

export const metadata: Metadata = {
  title: "Pricing and Fees",
  description: "Understand Vantel number types, rental durations, wallet pricing, fees, and refund conditions before you buy.",
  alternates: { canonical: "/pricing" },
};

const sections = [
  {
    icon: Clock3,
    title: "Number types and durations",
    points: [
      "Temporary numbers are offered for a short window. The exact duration is shown on the offer in minutes or hours.",
      "Rental numbers are offered for a longer period. The exact duration is shown in days.",
      "When the rental period ends, the number is released and the order is marked Expired. Messages are removed with the order.",
    ],
  },
  {
    icon: ReceiptText,
    title: "Pricing structure",
    points: [
      "Every offer shows one price in US dollars before purchase. That is the amount debited from your wallet.",
      "Vantel adds no separate order fee at confirmation. The displayed price is the final wallet debit.",
      "Prices come from the offer record and can change when stock is updated. If the price changes before you confirm, the order is rejected and you are asked to review it.",
      "Wallet balances use integer minor units (cents), so totals never suffer from floating-point rounding.",
    ],
  },
  {
    icon: CreditCard,
    title: "Deposits and additional fees",
    points: [
      "When Stripe is configured, you can add funds to your wallet through Stripe Checkout. Vantel never receives or stores full card details.",
      "A deposit is credited only after Stripe confirms the payment on the server. A browser redirect alone never adds funds.",
      "Your bank or card issuer may apply its own fees or exchange-rate margin. Those are outside Vantel's control and are not charged by Vantel.",
      "Withdrawals are not currently supported. No withdrawal button is shown because no withdrawal method is connected.",
    ],
  },
  {
    icon: RotateCcw,
    title: "Refund conditions",
    points: [
      "Failed fulfilment: if the provider cannot supply a number after your wallet is debited, the full price returns to your wallet automatically.",
      "Cancellation: while an order is 'Waiting for provider', you can cancel it and receive a full wallet refund.",
      "Active or completed numbers: you may request a refund. We review the provider status, usage, and your reason. Approved refunds go to your Vantel wallet, not back to your card.",
      "Third-party refusal: a number that was delivered correctly is normally not refundable only because WhatsApp, Telegram, Google, or another service refused it.",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="orb end-0 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">Pricing</span>
          <h1 className="section-title mt-5 text-ink">Simple pricing, written before you pay</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            Vantel does not use a subscription or a hidden checkout markup. You choose an offer, see the full price, and pay from your wallet. This page explains every charge and refund rule in plain language.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "No invented prices", text: "A price appears only on an offer with recorded stock." },
            { icon: ReceiptText, title: "Full debit shown", text: "The confirmation step shows the wallet debit and balance after." },
            { icon: FileText, title: "No hidden order fee", text: "Vantel adds nothing beyond the displayed offer price." },
          ].map((item, index) => (
            <Reveal key={item.title} delay={index * 0.06}>
              <div className="card h-full p-5">
                <item.icon className="size-5 text-accent-2" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-semibold text-ink">{item.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {sections.map((section, index) => (
            <Reveal key={section.title} delay={index * 0.05}>
              <section className="card h-full p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-[12px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
                    <section.icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-ink">{section.title}</h2>
                </div>
                <ul className="mt-4 space-y-3">
                  {section.points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /> {point}
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="card-premium mt-10 flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-ink">See current prices in the marketplace</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Only live, verified offers appear with a price. If no stock is available, the marketplace will tell you instead of showing a placeholder.
              </p>
            </div>
            <Link href="/marketplace" className="btn btn-primary shrink-0">
              Explore numbers <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
