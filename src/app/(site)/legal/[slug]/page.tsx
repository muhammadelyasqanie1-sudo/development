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
  return { title: page.title, description: `${page.title} for Vantel.`, alternates: { canonical: `/legal/${page.slug}` } };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getLegalPage(slug);
  if (!page) notFound();
  return (
    <div className="relative overflow-hidden">
      <div className="container-page relative py-12 lg:py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted">Back to home</Link>
        <article className="card p-6 sm:p-9 mt-8">
          <h1 className="text-3xl font-semibold">{page.title}</h1>
          <p className="mt-3 text-sm text-muted">Last updated {formatDate(page.updated_at)}</p>
        </article>
      </div>
    </div>
  );
}
