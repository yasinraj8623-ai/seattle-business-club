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

  let error: unknown = null;
  let orderId: string | null = null;
  const db = secretDb();

  if (event.type.startsWith("checkout.session.")) {
    const session = event.data.object as Stripe.Checkout.Session;
    orderId = session.metadata?.orderId ?? null;
    if (!orderId) return NextResponse.json({ received: true });

    if (
      (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") &&
      session.payment_status === "paid"
    ) {
      const shipping = session.collected_information?.shipping_details;
      // Guests type their email on Stripe's page; members' orders already have one.
      const email = session.customer_details?.email;
      if (email) await db.from("orders").update({ email }).eq("id", orderId).is("email", null);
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
  } else if (event.type === "charge.refunded" || event.type === "refund.failed") {
    // Covers refunds made here and in the Stripe Dashboard. Stripe's running total is the truth.
    try {
      const object = event.data.object as Stripe.Charge | Stripe.Refund;
      const charge =
        event.type === "charge.refunded"
          ? (object as Stripe.Charge)
          : await stripe().charges.retrieve(String((object as Stripe.Refund).charge));
      const paymentIntent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;

      const { data: payment } = await db
        .from("payments")
        .select("order_id")
        .eq("stripe_payment_intent", paymentIntent ?? "")
        .maybeSingle();
      if (!payment) return NextResponse.json({ received: true }); // not a website order
      orderId = payment.order_id;

      if (event.type === "refund.failed") console.error("stripe refund failed", orderId, event.data.object.id);
      ({ error } = await db.rpc("record_refund", { p_order: orderId, p_refunded: charge.amount_refunded }));
    } catch (err) {
      error = err;
    }
  }

  if (error) {
    console.error("stripe webhook failed", event.type, orderId, error);
    return NextResponse.json({ error: "Try again" }, { status: 500 }); // Stripe retries
  }
  return NextResponse.json({ received: true });
}
