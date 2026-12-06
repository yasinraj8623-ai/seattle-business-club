import "server-only";
import { sendEmail } from "@/lib/email";
import { formatMoney, orderCode } from "@/lib/shop";
import { siteUrl, stripe } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

// Callers must have checked requireAdmin(). Everything here uses the secret key.

export type RefundInput = { orderId: string; amountCents: number; restock: boolean; notify: boolean };

const REFUNDABLE = ["paid", "fulfilled", "partially_refunded"];

/** Refunds through Stripe, records it on the order, and optionally returns stock and emails the buyer. */
export async function refundOrder({ orderId, amountCents, restock, notify }: RefundInput): Promise<string | null> {
  const db = secretDb();
  const { data: order } = await db
    .from("orders")
    .select("order_number, email, access_token, status, total_cents, refunded_cents, payments(stripe_payment_intent)")
    .eq("id", orderId)
    .maybeSingle()
    .throwOnError();
  if (!order || !REFUNDABLE.includes(order.status)) return "This order can't be refunded.";

  const remaining = order.total_cents - order.refunded_cents;
  if (!Number.isInteger(amountCents) || amountCents < 1 || amountCents > remaining) {
    return `Enter an amount between $0.01 and ${formatMoney(remaining)}.`;
  }
  const paymentIntent = order.payments[0]?.stripe_payment_intent;
  if (!paymentIntent) return "No Stripe payment was recorded for this order.";

  try {
    await stripe().refunds.create(
      { payment_intent: paymentIntent, amount: amountCents, reason: "requested_by_customer" },
      // Same order, same amount, same starting point: a double click doesn't refund twice.
      { idempotencyKey: `refund-${orderId}-${order.refunded_cents}-${amountCents}` },
    );
  } catch (err) {
    console.error("stripe refund failed", orderId, err);
    return err instanceof Error ? `Stripe refused the refund: ${err.message}` : "Stripe refused the refund.";
  }

  const refunded = order.refunded_cents + amountCents;
  // Stripe's webhook sends the same total, so recording it here as well is harmless.
  await db.rpc("record_refund", { p_order: orderId, p_refunded: refunded }).throwOnError();
  if (restock) await db.rpc("restock_order", { p_order: orderId }).throwOnError();

  if (notify && order.email) {
    const full = refunded >= order.total_cents;
    await sendEmail({
      to: order.email,
      subject: `${full ? "Refund" : "Partial refund"} for order ${orderCode(order.order_number)}`,
      content: {
        heading: full ? "Your order has been refunded" : "Part of your order has been refunded",
        body: `We've refunded ${formatMoney(amountCents)} for order ${orderCode(order.order_number)}.\n\nIt usually reaches your card within 5 to 10 business days.`,
        button: { label: "View your order", url: `${siteUrl()}/orders/${order.access_token}` },
      },
      text: `We've refunded ${formatMoney(amountCents)} for order ${orderCode(order.order_number)}.\n\nIt usually reaches your card within 5 to 10 business days.\n\nView your order: ${siteUrl()}/orders/${order.access_token}`,
    });
  }
  return null;
}
