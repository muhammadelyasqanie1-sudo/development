import type { Metadata } from "next";
import { ContentManager } from "@/components/admin/ContentManager";
import { DashboardHeader } from "@/components/dashboard/DashboardShell";
import { listAdminFaqs, listAdminLegal, listAdminTestimonials } from "@/lib/admin-data";
import { requirePageAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin Content & Reviews" };

export default async function AdminContentPage() {
  await requirePageAdmin("/admin/content");
  const faqs = listAdminFaqs();
  const legal = listAdminLegal();
  const testimonials = listAdminTestimonials();

  return (
    <>
      <DashboardHeader
        title="Content & reviews"
        description="Edit FAQ entries, legal pages, and customer review moderation. Changes to public pages are live immediately."
      />
      <ContentManager faqs={faqs} legal={legal} testimonials={testimonials} />
    </>
  );
}
