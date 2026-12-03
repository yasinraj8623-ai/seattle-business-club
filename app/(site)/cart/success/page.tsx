import Link from "next/link";
import { secretDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/viewer";
import ClearCart from "./ClearCart";

export const metadata = { title: "Thank you", robots: { index: false }, referrer: "no-referrer" as const };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const sessionId = (await searchParams).session_id ?? "";

  // Stripe adds its checkout id to this address; it leads to the buyer's private order link.
  let token: string | null = null;
  if (/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sessionId)) {
    const { data } = await secretDb().from("orders").select("access_token").eq("stripe_session_id", sessionId).maybeSingle();
    token = data?.access_token ?? null;
  }
  const member = (await getViewer())?.allowed;

  return (
    <main>
      <section className="mx-auto max-w-xl space-y-4 px-5 pb-20 pt-32 text-center sm:pt-40 md:pt-48">
        <ClearCart />
        <h1 className="text-[32px] font-medium text-[#1E1E1E]">Thank you for your order</h1>
        <p className="text-[#1E1E1E]/60">
          A confirmation email is on its way. The order shows as paid once the payment is confirmed, usually within a
          minute.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {token && (
            <Link href={`/orders/${token}`} className="bg-[#4A5DF9] px-6 py-3 font-medium text-white">
              View your order
            </Link>
          )}
          {member && (
            <Link href="/account/orders" className="border border-gray-300 px-6 py-3 font-medium text-[#1E1E1E]">
              My orders
            </Link>
          )}
          <Link href="/shop" className="border border-gray-300 px-6 py-3 font-medium text-[#1E1E1E]">
            Back to the shop
          </Link>
        </div>
      </section>
    </main>
  );
}
