import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { sendOrderEmails } from "@/lib/order-email";
import { stripe } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

// The only place an order becomes "paid". The signature proves the request really came from Stripe.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  if (!event.type.startsWith("checkout.session.")) return NextResponse.json({ received: true });

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.orderId;
  if (!orderId) return NextResponse.json({ received: true });

  const db = secretDb();
  let error = null;

  if (
    (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") &&
    session.payment_status === "paid"
  ) {
    const shipping = session.collected_information?.shipping_details;
    ({ error } = await db.rpc("mark_order_paid", {
      p_order: orderId,
      p_payment_intent: String(session.payment_intent),
      p_amount: session.amount_total,
      p_tax: session.total_details?.amount_tax ?? 0,
      p_name: shipping?.name ?? session.customer_details?.name ?? null,
      p_address: shipping?.address ?? null,
    }));
    if (!error) await sendOrderEmails(orderId);
  } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    ({ error } = await db.rpc("cancel_order", { p_order: orderId }));
  }

  if (error) {
    console.error("stripe webhook failed", event.type, orderId, error);
    return NextResponse.json({ error: "Try again" }, { status: 500 }); // Stripe retries
  }
  return NextResponse.json({ received: true });
}
