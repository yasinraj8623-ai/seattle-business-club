import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import OrderSummary from "@/components/shop/OrderSummary";
import { orderByToken } from "@/lib/order-access";
import { orderCode } from "@/lib/shop";
import RequestCancellation from "./RequestCancellation";

// Private: reachable only with the link the buyer received. Never indexed or shared with other sites.
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await orderByToken(token);
  if (!order) notFound();

  return (
    <main>
      <section className="mx-auto max-w-3xl space-y-6 px-5 pb-20 pt-28 sm:pt-32">
        <div className="space-y-1">
          <h1 className="text-[28px] font-medium text-[#1E1E1E]">Order {orderCode(order.orderNumber)}</h1>
          <p className="text-sm text-[#1E1E1E]/60">Keep this link private: anyone with it can see this order.</p>
        </div>

        <OrderSummary order={order}>
          {order.status === "paid" && order.cancelRequestedAt && (
            <p className="border-t border-gray-200 pt-3 text-amber-800">
              Cancellation requested. The club will contact you and refund the order.
            </p>
          )}
          {order.status === "paid" && !order.cancelRequestedAt && !order.fulfilledAt && (
            <RequestCancellation token={token} />
          )}
          {(order.status === "refunded" || order.status === "partially_refunded") && (
            <p className="border-t border-gray-200 pt-3 text-gray-500">
              Refunds usually reach your card within 5 to 10 business days.
            </p>
          )}
        </OrderSummary>

        <p className="text-sm text-[#1E1E1E]/60">
          Questions about this order?{" "}
          <Link href={`/contact?subject=${encodeURIComponent(`Order ${orderCode(order.orderNumber)}`)}`} className="text-[#4A5DF9] underline">
            Contact the club
          </Link>
        </p>
      </section>
    </main>
  );
}
