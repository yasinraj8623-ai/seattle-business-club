import Link from "next/link";
import OrderSummary from "@/components/shop/OrderSummary";
import OrderCustomerActions from "./OrderCustomerActions";
import ListPagination from "@/components/ListPagination";
import { pageParam, paging } from "@/lib/paging";
import { ORDER_COLUMNS, type OrderRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export const metadata = { title: "My orders", robots: { index: false } };

const PAGE_SIZE = 10;

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireViewer("/account/orders");
  const db = await serverDb();
  const { count } = await db
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .throwOnError();
  const { page, totalPages, from, to } = paging(pageParam((await searchParams).page), count ?? 0, PAGE_SIZE);

  // Filtered by user too: an admin can read every order, but this page is "my orders".
  const { data } = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, to)
    .throwOnError();
  const orders = (data ?? []) as unknown as OrderRow[];

  return (
    <main>
      <section className="mx-auto max-w-3xl space-y-6 px-5 pb-20 pt-32 sm:pt-40 md:pt-48">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-medium text-[#1E1E1E]">My orders</h1>
            <p className="text-sm text-[#1E1E1E]/60">{user.email}</p>
          </div>
          <Link href="/account" className="border border-gray-300 px-4 py-2 text-sm text-[#1E1E1E]">
            My profile
          </Link>
        </div>
        {orders.map((o) => (
          <OrderSummary key={o.id} order={o}>
            <OrderCustomerActions order={o} />
          </OrderSummary>
        ))}
        <ListPagination
          page={page}
          totalPages={totalPages}
          hrefFor={(p) => (p === 1 ? "/account/orders" : `/account/orders?page=${p}`)}
        />
        {orders.length === 0 && (
          <p className="text-[#1E1E1E]/60">
            No orders yet.{" "}
            <Link href="/shop" className="text-[#4A5DF9] underline">
              Visit the shop
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
