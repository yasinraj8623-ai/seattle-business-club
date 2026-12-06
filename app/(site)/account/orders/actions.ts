"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { cancelUnpaidOrder } from "@/lib/pending-orders";
import { orderCode } from "@/lib/shop";
import { siteUrl, stripe } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";

type Result = { ok: true } | { ok: false; error: string };

/** One of the signed-in customer's own orders, or null. */
async function ownOrder(orderId: string) {
  const viewer = await requireViewer("/account/orders");
  if (!z.uuid().safeParse(orderId).success) return null;
  const { data } = await secretDb()
    .from("orders")
    .select("id, order_number, email, status, stripe_session_id, fulfilled_at, cancel_requested_at")
    .eq("id", orderId)
    .eq("user_id", viewer.id) // only the customer's own order
    .maybeSingle()
    .throwOnError();
  return data;
}

/** Reopens Stripe's payment page for an unpaid order, while it is still valid. */
export async function completePayment(orderId: string): Promise<{ error: string }> {
  const order = await ownOrder(orderId);
  if (!order || order.status !== "pending") return { error: "This order no longer needs payment. Refresh the page." };
  if (!order.stripe_session_id) return { error: "This checkout can't be reopened. Check out again from your cart." };

  let url: string | null = null;
  try {
    const session = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
    if (session.status === "complete") return { error: "Payment received. It will show as confirmed in a minute." };
    if (session.status === "open") url = session.url;
  } catch (err) {
    console.error("completePayment failed", orderId, err);
    return { error: "Could not reach the payment page. Try again." };
  }
  if (!url) return { error: "This checkout has expired. Check out again from your cart." };

  redirect(url);
}

/** Unpaid orders only: no money has moved, so the customer can cancel them alone. */
export async function cancelOrder(orderId: string): Promise<Result> {
  const order = await ownOrder(orderId);
  if (!order || order.status !== "pending") return { ok: false, error: "Only an unpaid order can be cancelled here." };

  try {
    if (!(await cancelUnpaidOrder(order))) {
      return { ok: false, error: "This order has just been paid. Refresh the page." };
    }
  } catch (err) {
    console.error("customer cancelOrder failed", orderId, err);
    return { ok: false, error: "Could not cancel. Try again." };
  }
  revalidatePath("/account/orders");
  return { ok: true };
}

/** Paid orders: the customer asks, the club decides and refunds. */
export async function requestCancellation(orderId: string, reason: string): Promise<Result> {
  const order = await ownOrder(orderId);
  if (!order || order.status !== "paid" || order.fulfilled_at) {
    return { ok: false, error: "This order can no longer be cancelled online. Contact the club." };
  }
  if (order.cancel_requested_at) return { ok: true };

  const note = reason.trim().slice(0, 500) || null;
  const { data } = await secretDb()
    .from("orders")
    .update({ cancel_requested_at: new Date().toISOString(), cancel_reason: note })
    .eq("id", order.id)
    .eq("status", "paid") // not if it shipped meanwhile
    .select("id")
    .throwOnError();
  if (!data?.length) return { ok: false, error: "This order has just shipped. Contact the club." };

  if (process.env.NOTIFY_EMAIL) {
    await sendEmail({
      to: process.env.NOTIFY_EMAIL,
      subject: `Cancellation request for order ${orderCode(order.order_number)}`,
      content: {
        heading: "Cancellation request",
        body: `${order.email} asked to cancel order ${orderCode(order.order_number)}.${note ? `\n\nReason: ${note}` : ""}\n\nDon't ship it yet.`,
        button: { label: "Review the order", url: `${siteUrl()}/admin/orders` },
      },
      text: `${order.email} asked to cancel order ${orderCode(order.order_number)}.${note ? `\n\nReason: ${note}` : ""}\n\nDon't ship it yet. Review it here: ${siteUrl()}/admin/orders`,
    });
  }
  revalidatePath("/account/orders");
  revalidatePath("/admin/orders");
  return { ok: true };
}
