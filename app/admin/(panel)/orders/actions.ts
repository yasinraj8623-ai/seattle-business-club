"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { cancelUnpaidOrder } from "@/lib/pending-orders";
import { refundOrder } from "@/lib/refunds";
import { secretDb } from "@/lib/supabase/admin";
import { serverDb } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

function refresh() {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/inventory");
  revalidatePath("/account/orders");
  revalidatePath("/shop");
}

export async function markFulfilled(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;

  const db = await serverDb();
  // Only a paid order can be shipped.
  await db
    .from("orders")
    .update({ status: "fulfilled", fulfilled_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "paid")
    .throwOnError();
  revalidatePath("/admin/orders");
  revalidatePath("/account/orders");
}

const refundSchema = z.object({
  orderId: z.uuid(),
  amountCents: z.number().int().min(1),
  restock: z.boolean(),
  notify: z.boolean(),
});

export async function refund(input: z.input<typeof refundSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the amount and try again." };

  let error: string | null;
  try {
    error = await refundOrder(parsed.data);
  } catch (err) {
    // Stripe may already have refunded; its webhook will still update the order.
    console.error("refund bookkeeping failed", parsed.data.orderId, err);
    error = "The refund was sent, but the order could not be updated. Refresh in a minute and check it.";
  }
  refresh();
  return error ? { ok: false, error } : { ok: true };
}

export async function cancelPending(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Order not found." };

  try {
    const { data: order } = await secretDb()
      .from("orders")
      .select("id, stripe_session_id")
      .eq("id", id)
      .eq("status", "pending")
      .maybeSingle()
      .throwOnError();
    if (!order) return { ok: false, error: "This order is no longer awaiting payment." };
    if (!(await cancelUnpaidOrder(order))) {
      return { ok: false, error: "The customer has just paid. Refresh to see it as paid." };
    }
  } catch (err) {
    console.error("cancelPending failed", id, err);
    return { ok: false, error: "Could not cancel. Try again." };
  }

  refresh();
  return { ok: true };
}

export async function dismissCancelRequest(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Order not found." };

  const db = await serverDb();
  const { error } = await db.from("orders").update({ cancel_requested_at: null, cancel_reason: null }).eq("id", id);
  if (error) {
    console.error("dismissCancelRequest failed", error);
    return { ok: false, error: "Could not update the order." };
  }
  refresh();
  return { ok: true };
}
