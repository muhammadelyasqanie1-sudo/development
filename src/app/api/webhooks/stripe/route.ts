import { NextResponse } from "next/server";
import { handleStripeWebhook } from "@/lib/payments/stripe";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawPayload = await request.text();
  if (rawPayload.length > 512 * 1024) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }
  try {
    const result = await handleStripeWebhook(rawPayload, request.headers.get("stripe-signature"));
    return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Stripe webhook route error:", error);
    return NextResponse.json({ error: "Webhook failed." }, { status: 500 });
  }
}
