"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

export default function CartLink() {
  const count = useCart().reduce((n, l) => n + l.quantity, 0);

  return (
    <div className="flex gap-4 text-sm font-medium">
      <Link href="/account/orders" className="text-[#1E1E1E] hover:text-[#4A5DF9]">
        My orders
      </Link>
      <Link href="/cart" className="text-[#4A5DF9]">
        Cart ({count})
      </Link>
    </div>
  );
}
