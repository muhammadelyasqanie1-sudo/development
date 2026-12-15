import type { Metadata } from "next";
import { ArrowRight, Building2, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Contact and Support",
  description: "Contact Vantel through the support centre or by email. Get help with orders, payments, numbers, and refunds.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const session = await getSession();
  const settings = getPublicSettings();

  return (
    <div className="relative overflow-hidden">
      <div className="orb -start-24 top-0 size-[24rem] bg-accent/20" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">Contact</span>
          <h1 className="section-title mt-5 text-ink">Talk to the team behind the marketplace</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            Support runs through trackable tickets, so your request keeps its history and status. You can also reach us by email when a support address is published.
          </p>
        </div>

        <div className="mt-9 grid gap-5 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <span className="grid size-11 place-items-center rounded-[13px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
              <MessageSquareText className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-ink">Support centre</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Open a ticket for account, payment, order, number, or refund questions. Add a screenshot or PDF up to 2 MB. You will see replies, priority, and status changes in the same thread.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {session ? (
                <>
                  <Link href="/dashboard/support" className="btn btn-primary">
                    Open support centre <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                  <Link href="/dashboard/support?new=1" className="btn btn-secondary">Create a new ticket</Link>
                </>
              ) : (
                <>
                  <Link href={`/login?next=${encodeURIComponent("/dashboard/support")}`} className="btn btn-primary">
                    Sign in to open a ticket <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                  <Link href="/register" className="btn btn-secondary">Create an account</Link>
                </>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="card p-5">
              <span className="grid size-10 place-items-center rounded-[12px] border border-line-strong bg-white/[0.03] text-accent-2">
                <Mail className="size-[18px]" aria-hidden="true" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-ink">Email</h2>
              {settings.supportEmail ? (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Write to{" "}
                  <a href={`mailto:${settings.supportEmail}`} className="text-accent-2 hover:underline">{settings.supportEmail}</a>. Include your order reference if the question is about an order.
                </p>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  No public support email is configured. Use the support centre in your dashboard so your request is tracked.
                </p>
              )}
            </div>
            <div className="card p-5">
              <span className="grid size-10 place-items-center rounded-[12px] border border-line-strong bg-white/[0.03] text-accent-2">
                <ShieldCheck className="size-[18px]" aria-hidden="true" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-ink">Keep your account safe</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Vantel staff will never ask for your password or a full authenticator code. Do not send card numbers in a ticket.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-line bg-white/[0.02] p-5 text-xs leading-relaxed text-muted">
          <Building2 className="mt-0.5 size-4 shrink-0 text-accent-2" aria-hidden="true" />
          <p>
            Operator details: Vantel is a trading name for the operator of this website. The legal entity name, registration details, and registered address are available through the support centre. Please add them here before launch if your jurisdiction requires publication.
          </p>
        </div>
      </div>
    </div>
  );
}
