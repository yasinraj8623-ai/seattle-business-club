import Link from "next/link";
import OrderSummary from "@/components/shop/OrderSummary";
import { requireAdmin } from "@/lib/admin-auth";
import { ORDER_COLUMNS, ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import OrderActions from "./_components/OrderActions";
import ListPagination from "@/components/ListPagination";
import { pageHref, pageParam, paging } from "@/lib/paging";

const PAGE_SIZE = 20;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const requested = params.status;
  const status = ORDER_STATUSES.find((s) => s === requested) ?? "paid"; // paid = waiting to be shipped

  const db = await serverDb();
  const { count } = await db
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", status)
    .throwOnError();
  const { page, totalPages, from, to } = paging(pageParam(params.page), count ?? 0, PAGE_SIZE);
  const { data } = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("status", status)
    // Cancellation requests first: they need an answer before the order ships.
    .order("cancel_requested_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, to)
    .throwOnError();
  const rows = (data ?? []) as unknown as OrderRow[];

  const { count: requests } = await db
    .from("orders")
    .select("id", { count: "exact", head: true })
    .not("cancel_requested_at", "is", null)
    .in("status", ["paid", "fulfilled", "partially_refunded"]);

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">Orders</h1>
      {!!requests && (
        <p className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {requests} cancellation request{requests === 1 ? "" : "s"} waiting. They are listed first under Paid.
        </p>
      )}
      <nav className="flex flex-wrap gap-x-4 border-b text-sm">
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`py-2 ${s === status ? "border-b-2 border-[#4A5DF9] text-[#4A5DF9]" : "text-gray-500"}`}
          >
            {ORDER_STATUS_LABEL[s]}
          </Link>
        ))}
      </nav>

      {rows.map((order) => (
        <OrderSummary key={order.id} order={order}>
          <div className="space-y-3 border-t border-gray-200 pt-3">
            <p className="text-gray-500">
              {order.email ?? "Email not received yet"} · {order.userId ? "Member" : "Guest"}
            </p>
            {order.cancelRequestedAt && (
              <p className="border border-amber-200 bg-amber-50 p-2 text-amber-900">
                Cancellation requested{order.cancelReason ? `: “${order.cancelReason}”` : ""}
              </p>
            )}
            <OrderActions order={order} />
          </div>
        </OrderSummary>
      ))}
      {rows.length === 0 && (
        <p className="py-8 text-center text-sm text-gray-500">No {ORDER_STATUS_LABEL[status].toLowerCase()} orders.</p>
      )}
      <ListPagination page={page} totalPages={totalPages} hrefFor={(p) => pageHref("/admin/orders", { status }, p)} />
      <p className="text-xs text-gray-500">
        Refunds made in the Stripe dashboard also show here, but don&rsquo;t change stock.
      </p>
    </div>
  );
}
