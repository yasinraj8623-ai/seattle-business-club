"use server";

import { revalidatePath } from "next/cache";
import { sendEmail } from "@/lib/email";
import { orderByToken } from "@/lib/order-access";
import { orderCode } from "@/lib/shop";
import { siteUrl } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

/** A buyer with the private link asks to cancel a paid order that hasn't shipped. The club decides. */
export async function requestCancellationByToken(token: string, reason: string): Promise<{ ok: boolean; error?: string }> {
  const order = await orderByToken(token);
  if (!order || order.status !== "paid" || order.fulfilledAt) {
    return { ok: false, error: "This order can no longer be cancelled online. Contact the club." };
  }
  if (order.cancelRequestedAt) return { ok: true };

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
      subject: `Cancellation request for order ${orderCode(order.orderNumber)}`,
      content: {
        heading: "Cancellation request",
        body: `${order.email ?? "A guest"} asked to cancel order ${orderCode(order.orderNumber)}.${note ? `\n\nReason: ${note}` : ""}\n\nDon't ship it yet.`,
        button: { label: "Review the order", url: `${siteUrl()}/admin/orders` },
      },
      text: `${order.email ?? "A guest"} asked to cancel order ${orderCode(order.orderNumber)}.${note ? `\n\nReason: ${note}` : ""}\n\nDon't ship it yet. Review it here: ${siteUrl()}/admin/orders`,
    });
  }
  revalidatePath(`/orders/${token}`);
  revalidatePath("/admin/orders");
  return { ok: true };
}
