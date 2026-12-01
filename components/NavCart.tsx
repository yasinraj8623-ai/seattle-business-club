"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";

// Only appears once there is something in the cart, to keep the navbar quiet.
export default function NavCart() {
  const count = useCart().reduce((n, line) => n + line.quantity, 0);
  if (!count) return null;

  return (
    <Link href="/cart" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} className="relative p-2 text-white">
      <ShoppingBag className="size-5" />
      <span className="absolute -right-0.5 -top-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-[#4A5DF9] px-1 text-[11px] font-semibold leading-4.5">
        {count}
      </span>
    </Link>
  );
}
