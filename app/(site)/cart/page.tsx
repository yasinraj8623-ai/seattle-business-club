import type { Metadata } from "next";
import CartView from "./_components/CartView";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:pt-32 md:pt-36">
        <h1 className="mb-8 text-[28px] font-medium text-[#1E1E1E] sm:text-[32px]">Your cart</h1>
        <CartView />
      </section>
    </main>
  );
}
