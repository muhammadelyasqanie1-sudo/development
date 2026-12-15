import type { Metadata } from "next";
import { SupportCenter, type TicketListItem } from "@/components/dashboard/SupportCenter";
import { requirePageUser } from "@/lib/auth";
import { listUserTickets } from "@/lib/support";

export const metadata: Metadata = { title: "Support" };

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const session = await requirePageUser("/dashboard/support");
  const params = await searchParams;
  const tickets = listUserTickets(session.id) as unknown as TicketListItem[];

  return <SupportCenter tickets={tickets} initialNew={params.new === "1"} />;
}
