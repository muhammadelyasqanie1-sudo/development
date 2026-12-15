import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetailView } from "@/components/dashboard/OrderDetailView";
import { requirePageUser } from "@/lib/auth";
import { getOrderDetail } from "@/lib/orders";

export const metadata: Metadata = { title: "Order Details" };

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageUser("/dashboard/orders");
  const { id } = await params;
  const order = getOrderDetail(id, { id: session.id, role: session.role });
  if (!order || order.userId !== session.id) notFound();

  return <OrderDetailView initialOrder={order} />;
}
