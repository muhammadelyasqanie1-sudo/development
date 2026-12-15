import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLegalPage } from "@/lib/catalog";
import { formatDate } from "@/lib/format";

const LEGAL_LINKS = [
  { slug: "terms", label: "Terms of Service" },
  { slug: "privacy-policy", label: "Privacy Policy" },
  { slug: "refund-policy", label: "Refund Policy" },
  { slug: "acceptable-use-policy", label: "Acceptable Use Policy" },
];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getLegalPage(slug);
  if (!page) return { title: "Policy not found" };
  return {
    title: page.title,
    description: `${page.title} for Vantel, updated ${formatDate(page.updated_at)}.`,
    alternates: { canonical: `/legal/${page.slug}` },
  };
}

function LegalBody({ body }: { body: string }) {
  const blocks = body.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  return (
    <div className="prose-legal">
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const first = lines[0];
        const isHeading = lines.length === 1 && first.length < 90 && !first.endsWith(".") && !first.startsWith("-");
        if (isHeading) {
          return <h2 key={index}>{first}</h2>;
        }
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index} className="mb-4 list-disc space-y-2 ps-5 text-sm text-[#b8c1d6]">
              {lines.map((line) => (
                <li key={line} className="leading-relaxed">{line.slice(2)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="whitespace-pre-line text-[0.94rem]">
            {block}
          </p>
        );
      })}
    </div>
  );
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getLegalPage(slug);
  if (!page) notFound();

  return (
    <div className="relative overflow-hidden">
      <div className="orb end-0 top-0 size-[22rem] bg-accent/15" aria-hidden="true" />
      <div className="container-page relative py-12 lg:py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" /> Back to home
        </Link>

        <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr] lg:items-start">
          <aside className="card p-4 lg:sticky lg:top-24">
            <p className="px-2 pb-2 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Legal documents</p>
            <nav aria-label="Legal documents" className="space-y-1">
              {LEGAL_LINKS.map((link) => (
                <Link
                  key={link.slug}
                  href={`/legal/${link.slug}`}
                  className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm transition ${
                    link.slug === page.slug ? "bg-accent/15 text-ink" : "text-[#aeb8ce] hover:bg-white/[0.04] hover:text-ink"
                  }`}
                >
                  <FileText className="size-3.5 shrink-0" aria-hidden="true" /> {link.label}
                </Link>
              ))}
            </nav>
            <p className="mt-4 border-t border-line px-2 pt-3 text-xs leading-relaxed text-muted">
              Last updated {formatDate(page.updated_at)}. Questions? Use the support centre.
            </p>
          </aside>

          <article className="card p-6 sm:p-9">
            <span className="eyebrow">Legal</span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{page.title}</h1>
            <p className="mt-3 text-sm text-muted">Last updated {formatDate(page.updated_at)}</p>
            <div className="mt-7">
              <LegalBody body={page.body} />
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
