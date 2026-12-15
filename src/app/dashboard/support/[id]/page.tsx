import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TicketThread } from "@/components/dashboard/TicketThread";
import { requirePageUser } from "@/lib/auth";
import { getTicketDetail } from "@/lib/support";

export const metadata: Metadata = { title: "Support Ticket" };

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageUser("/dashboard/support");
  const { id } = await params;
  const ticket = getTicketDetail(id);
  if (!ticket || ticket.userId !== session.id) notFound();

  return <TicketThread initialTicket={ticket} />;
}
