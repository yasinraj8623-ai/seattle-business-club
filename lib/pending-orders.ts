import "server-only";
import { stripe } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

type Pending = { id: string; stripe_session_id: string | null };

/**
 * Cancels one unpaid order and gives its stock back. Stripe's payment page is closed first, so it
 * can't be paid afterwards. A checkout Stripe already completed is left alone: the webhook marks it paid.
 * Returns false when it was left alone.
 */
export async function cancelUnpaidOrder(order: Pending) {
  if (order.stripe_session_id) {
    const session = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
    if (session.status === "complete") return false; // paid, or paying: never cancel it
    if (session.status === "open") await stripe().checkout.sessions.expire(session.id);
  }
  await secretDb().rpc("cancel_order", { p_order: order.id }).throwOnError(); // only changes a pending order
  return true;
}

/**
 * Cancels a buyer's own unpaid orders, so a new checkout doesn't hold the same stock twice.
 * Members are matched by account, guests by their browser.
 */
export async function releasePendingOrders(owner: { userId: string } | { checkoutKey: string }) {
  let query = secretDb().from("orders").select("id, stripe_session_id").eq("status", "pending");
  query = "userId" in owner ? query.eq("user_id", owner.userId) : query.eq("checkout_key", owner.checkoutKey);
  const { data } = await query.throwOnError();

  for (const order of data ?? []) {
    try {
      await cancelUnpaidOrder(order);
    } catch (err) {
      // Leave it; Stripe expires it on its own within about 30 minutes.
      console.error("releasePendingOrders failed", order.id, err);
    }
  }
}
