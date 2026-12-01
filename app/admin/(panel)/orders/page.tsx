import Link from "next/link";
import OrderSummary from "@/components/shop/OrderSummary";
import { Button } from "@/components/ui/shadcn/button";
import { requireAdmin } from "@/lib/admin-auth";
import { ORDER_COLUMNS, ORDER_STATUSES, type OrderRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import { markFulfilled } from "./actions";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const requested = (await searchParams).status;
  const status = ORDER_STATUSES.find((s) => s === requested) ?? "paid"; // paid = waiting to be shipped

  const db = await serverDb();
  const { data } = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100)
    .throwOnError();
  const rows = (data ?? []) as unknown as OrderRow[];

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Orders</h1>
      <nav className="flex gap-4 border-b text-sm capitalize">
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`py-2 ${s === status ? "border-b-2 border-[#4A5DF9] text-[#4A5DF9]" : "text-gray-500"}`}
          >
            {s}
          </Link>
        ))}
      </nav>

      {rows.map((order) => (
        <OrderSummary key={order.id} order={order}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-gray-500">{order.email}</span>
            {order.status === "paid" && (
              <form action={markFulfilled.bind(null, order.id)}>
                <Button type="submit" size="sm">
                  Mark as shipped
                </Button>
              </form>
            )}
          </div>
        </OrderSummary>
      ))}
      {rows.length === 0 && <p className="py-8 text-center text-sm text-gray-500">No {status} orders.</p>}
      <p className="text-xs text-gray-500">Refunds are made in the Stripe dashboard.</p>
    </div>
  );
}
