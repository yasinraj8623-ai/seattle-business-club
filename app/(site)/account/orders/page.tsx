import Link from "next/link";
import OrderSummary from "@/components/shop/OrderSummary";
import { ORDER_COLUMNS, type OrderRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export const metadata = { title: "My orders", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireViewer("/account/orders");
  const db = await serverDb();

  // Filtered by user too: an admin can read every order, but this page is "my orders".
  const { data } = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("user_id", user.id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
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
          <OrderSummary key={o.id} order={o} />
        ))}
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
