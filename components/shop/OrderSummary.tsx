import { formatMoney, itemLabel, orderCode, type OrderRow } from "@/lib/shop";

export default function OrderSummary({ order, children }: { order: OrderRow; children?: React.ReactNode }) {
  const date = new Date(order.createdAt).toLocaleDateString("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "medium",
  });
  const address = order.shippingAddress;

  return (
    <article className="space-y-3 border border-gray-200 bg-white p-4 text-sm text-[#1E1E1E]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          Order {orderCode(order.orderNumber)} · {date}
        </p>
        <p className="capitalize text-[#4A5DF9]">{order.status}</p>
      </div>
      <ul className="space-y-1">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4">
            <span>
              {i.quantity} × {itemLabel(i.productName, i.variantName)}
              {i.sku && <span className="block text-xs text-gray-500">SKU: {i.sku}</span>}
            </span>
            <span>{formatMoney(i.unitPriceCents * i.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right">
        Shipping {formatMoney(order.shippingCents)} · Tax {formatMoney(order.taxCents)} ·{" "}
        <strong>Total {formatMoney(order.totalCents)}</strong>
      </p>
      {address && (
        <p className="text-gray-500">
          Ship to {order.shippingName}:{" "}
          {[address.line1, address.line2, address.city, address.state, address.postal_code].filter(Boolean).join(", ")}
        </p>
      )}
      {children}
    </article>
  );
}
