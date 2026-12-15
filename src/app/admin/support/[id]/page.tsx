import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminTicketView } from "@/components/admin/AdminTicketView";
import { requirePageStaff } from "@/lib/auth";
import { getTicketDetail } from "@/lib/support";

export const metadata: Metadata = { title: "Admin Support Ticket" };

export default async function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageStaff("/admin/support");
  const { id } = await params;
  const ticket = getTicketDetail(id);
  if (!ticket) notFound();

  return <AdminTicketView initialTicket={ticket} staffRole={session.role} />;
}
