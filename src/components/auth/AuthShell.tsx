import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { ShieldCheck, Wallet, Zap } from "lucide-react";

const points = [
  { icon: Zap, title: "Verified listings only", text: "Live offers come from recorded stock. Empty stock is shown as empty." },
  { icon: Wallet, title: "Wallet with an audit trail", text: "Every debit, refund, and reward has a reference in the ledger." },
  { icon: ShieldCheck, title: "Security by default", text: "HTTP-only sessions, CSRF protection, and optional two-factor authentication." },
];

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="container-page relative py-10 lg:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[24px] border border-line bg-[#0b1020]/75 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.8)] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden border-e border-line bg-[linear-gradient(160deg,rgba(101,88,245,0.26),rgba(13,18,32,0.96)_55%,rgba(22,200,232,0.14))] p-9 lg:flex">
          <div className="pointer-events-none absolute -start-16 -top-20 size-64 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <Link href="/" aria-label="Vantel home">
              <Logo />
            </Link>
            <p className="mt-10 text-[1.65rem] font-semibold leading-snug tracking-tight text-ink">
              A clearer way to buy and manage virtual numbers.
            </p>
            <ul className="mt-8 space-y-5">
              {points.map((point) => (
                <li key={point.title} className="flex gap-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[11px] border border-white/10 bg-white/[0.05] text-accent-2">
                    <point.icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{point.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{point.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative mt-10 text-[0.7rem] leading-relaxed text-muted">
            Vantel never guarantees acceptance by third-party services and never invents inventory, prices, or reviews.
          </p>
        </aside>

        <div className="p-6 sm:p-10">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
