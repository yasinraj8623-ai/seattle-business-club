import "server-only";
import { Resend } from "resend";
import { formatMoney, itemLabel, ORDER_COLUMNS, orderCode, type OrderRow } from "@/lib/shop";
import { siteUrl } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

function summary(order: OrderRow) {
  const a = order.shippingAddress;
  return [
    ...order.items.map(
      (i) => `${i.quantity} x ${itemLabel(i.productName, i.variantName)}${i.sku ? ` [${i.sku}]` : ""}  ${formatMoney(i.unitPriceCents * i.quantity)}`,
    ),
    "",
    `Subtotal: ${formatMoney(order.subtotalCents)}`,
    `Shipping: ${formatMoney(order.shippingCents)}`,
    `Tax: ${formatMoney(order.taxCents)}`,
    `Total: ${formatMoney(order.totalCents)}`,
    ...(a
      ? [
          "",
          "Ship to:",
          order.shippingName,
          a.line1,
          a.line2,
          [a.city, a.state, a.postal_code].filter(Boolean).join(", "),
        ].filter((line) => line !== null && line !== undefined)
      : []),
  ].join("\n");
}

// Emails the buyer and the club about a paid order. Never throws: the payment is already recorded.
export async function sendOrderEmails(orderId: string) {
  if (!process.env.RESEND_API_KEY) return;

  try {
    const { data } = await secretDb().from("orders").select(ORDER_COLUMNS).eq("id", orderId).single().throwOnError();
    const order = data as unknown as OrderRow;
    if (order.status !== "paid" || !order.email) return;

    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.EMAIL_FROM || "Seattle Business Club <onboarding@resend.dev>";
    const code = orderCode(order.orderNumber);

    const messages = [
      {
        key: `order-buyer/${orderId}`,
        to: order.email,
        subject: `Your order ${code} is confirmed`,
        text: `Thank you for your order.\n\n${summary(order)}\n\nView your order: ${siteUrl()}/orders/${order.accessToken}`,
      },
      ...(process.env.NOTIFY_EMAIL
        ? [
            {
              key: `order-club/${orderId}`,
              to: process.env.NOTIFY_EMAIL,
              subject: `New paid order ${code}`,
              text: `From ${order.email}${order.userId ? " (member)" : " (guest)"}\n\n${summary(order)}\n\n${siteUrl()}/admin/orders`,
            },
          ]
        : []),
    ];

    for (const { key, ...message } of messages) {
      // The idempotency key stops a repeated Stripe event from sending the same email twice.
      const { error } = await resend.emails.send({ from, ...message }, { idempotencyKey: key });
      if (error) console.error("order email failed", key, error);
    }
  } catch (err) {
    console.error("order email failed", orderId, err);
  }
}
