import Link from "next/link";
import ClearCart from "./ClearCart";

export const metadata = { title: "Thank you", robots: { index: false } };

export default function SuccessPage() {
  return (
    <main>
      <section className="mx-auto max-w-xl space-y-4 px-5 pb-20 pt-32 text-center sm:pt-40 md:pt-48">
        <ClearCart />
        <h1 className="text-[32px] font-medium text-[#1E1E1E]">Thank you for your order</h1>
        <p className="text-[#1E1E1E]/60">
          It shows as paid in your orders once the payment is confirmed, usually within a minute.
        </p>
        <Link href="/account/orders" className="inline-block bg-[#4A5DF9] px-6 py-3 font-medium text-white">
          View my orders
        </Link>
      </section>
    </main>
  );
}
