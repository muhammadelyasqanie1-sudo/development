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
  { icon: Globe2, title: "1. Select a country", text: "Open the marketplace or a country page. Countries without verified stock are clearly marked.", detail: "Tip: use the availability filter to hide sold-out offers." },
  { icon: MousePointerClick, title: "2. Choose a service and number type", text: "Service names are use-case categories. Pick temporary or rental.", detail: "Acceptance by third-party services is not guaranteed." },
  { icon: CreditCard, title: "3. Complete payment", text: "Add funds to your USD wallet through Stripe Checkout when configured.", detail: "Stripe confirms the payment on the server." },
  { icon: KeyRound, title: "4. Access your order", text: "Your order page shows the real status.", detail: "If the provider cannot supply a number, the order fails and the full amount returns." },
];

export default function HowItWorksPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">How it works</span>
          <h1 className="section-title mt-5 text-ink">From search to number, with no mystery steps</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">Vantel separates the wallet, the order, and the provider reservation.</p>
        </div>
      </div>
    </div>
  );
}
