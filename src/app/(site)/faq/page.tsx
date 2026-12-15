import type { Metadata } from "next";
import { ArrowRight, HelpCircle, MessageSquareText, Plus } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/providers";
import { listPublishedFaqs } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about Vantel inventory, wallet payments, order status, messaging, refunds, referrals, and acceptable use.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const faqs = listPublishedFaqs();
  const categories = Array.from(new Set(faqs.map((faq) => faq.category)));

  return (
    <div className="relative overflow-hidden">
      <div className="orb end-0 top-0 size-[24rem] bg-accent-2/15" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <div className="max-w-3xl">
          <span className="eyebrow">Help centre</span>
          <h1 className="section-title mt-5 text-ink">Frequently asked questions</h1>
          <p className="mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-muted">
            Straight answers about how Vantel works, what we will not promise, and how money and numbers move through the platform.
          </p>
        </div>

        {categories.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span key={category} className="badge badge-accent">{category}</span>
            ))}
          </div>
        ) : null}

        {faqs.length === 0 ? (
          <div className="card mt-8 p-8 text-center text-sm text-muted">
            No FAQ entries are published yet. Contact support through your dashboard for help.
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px] lg:items-start">
            <div className="space-y-3">
              {faqs.map((faq) => (
                <Reveal key={faq.id}>
                  <details className="card group p-0">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-start text-[0.98rem] font-medium text-ink [&::-webkit-details-marker]:hidden">
                      <span>{faq.question}</span>
                      <Plus className="size-4 shrink-0 text-muted transition group-open:rotate-45" aria-hidden="true" />
                    </summary>
                    <div className="border-t border-line px-5 py-4">
                      <span className="badge badge-neutral mb-3">{faq.category}</span>
                      <p className="text-sm leading-relaxed text-muted">{faq.answer}</p>
                    </div>
                  </details>
                </Reveal>
              ))}
            </div>

            <aside className="card p-5 lg:sticky lg:top-24">
              <span className="grid size-10 place-items-center rounded-[12px] border border-accent/25 bg-accent/10 text-[#c9c4ff]">
                <HelpCircle className="size-[18px]" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-semibold text-ink">Still need an answer?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Sign in and open a support ticket. You can attach a screenshot or PDF, track the status, and keep the whole conversation in one place.
              </p>
              <Link href="/dashboard/support" className="btn btn-primary mt-5 w-full">
                <MessageSquareText className="size-4" aria-hidden="true" /> Open support
              </Link>
              <Link href="/contact" className="btn btn-secondary mt-2.5 w-full">
                Contact options <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
