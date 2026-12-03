"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { setQuantity, useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/shop";
import { checkout, getCartItems, type CartItem } from "../actions";

const step = "flex size-9 items-center justify-center text-[#1E1E1E] disabled:opacity-30";

export default function CartView() {
  const lines = useCart();
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = lines.map((l) => l.variantId).join(",");

  useEffect(() => {
    let current = true;
    getCartItems(ids ? ids.split(",") : [])
      .then((result) => current && setItems(result))
      .catch(() => current && setError("Could not load your cart. Refresh to try again."));
    return () => {
      current = false;
    };
  }, [ids]);

  const rows = lines.flatMap((line) => {
    const item = items?.find((i) => i.variantId === line.variantId);
    return item ? [{ ...item, quantity: line.quantity }] : [];
  });
  const count = rows.reduce((n, r) => n + r.quantity, 0);
  const subtotal = rows.reduce((n, r) => n + r.priceCents * r.quantity, 0);
  const tooMany = rows.some((r) => r.quantity > r.stock);

  if (!items) return <p className="text-[#1E1E1E]/60">{error ?? "Loading…"}</p>;
  if (!rows.length) {
    return (
      <div className="flex flex-col items-center gap-4 border border-gray-200 py-16 text-center">
        <ShoppingBag className="size-10 text-[#1E1E1E]/30" />
        <p className="text-[#1E1E1E]/60">Your cart is empty.</p>
        <Link href="/shop" className="bg-[#4A5DF9] px-6 py-3 text-sm font-medium text-white">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.variantId} className="flex gap-4 border border-gray-200 p-3 text-[#1E1E1E] sm:p-4">
            <Link href={`/shop/${r.slug}`} className="relative size-24 shrink-0 bg-gray-100 sm:size-28">
              <Image src={r.image} alt={r.productName} fill sizes="112px" className="object-cover" />
            </Link>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <Link href={`/shop/${r.slug}`} className="font-medium hover:text-[#4A5DF9]">
                    {r.productName}
                  </Link>
                  {(r.color || r.size) && (
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#1E1E1E]/60">
                      {r.color && (
                        <span className="flex items-center gap-1.5">
                          {r.colorCode && (
                            <span className="size-3.5 rounded-full border border-black/20" style={{ backgroundColor: r.colorCode }} />
                          )}
                          {r.color}
                        </span>
                      )}
                      {r.size && <span>Size {r.size}</span>}
                    </p>
                  )}
                  {r.sku && <p className="text-xs text-[#1E1E1E]/40">SKU: {r.sku}</p>}
                  <p className="text-sm text-[#1E1E1E]/60">{formatMoney(r.priceCents)} each</p>
                </div>
                <p className="whitespace-nowrap font-medium">{formatMoney(r.priceCents * r.quantity)}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center border border-gray-300">
                  <button
                    type="button"
                    className={step}
                    aria-label={`One less ${r.productName}`}
                    disabled={r.quantity <= 1}
                    onClick={() => setQuantity(r.variantId, r.quantity - 1)}
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="w-8 text-center text-sm">{r.quantity}</span>
                  <button
                    type="button"
                    className={step}
                    aria-label={`One more ${r.productName}`}
                    disabled={r.quantity >= Math.min(r.stock, 20)}
                    onClick={() => setQuantity(r.variantId, r.quantity + 1)}
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setQuantity(r.variantId, 0)}
                  className="flex items-center gap-1.5 text-sm text-[#1E1E1E]/60 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                  Remove
                </button>
              </div>

              {r.quantity > r.stock && (
                <p className="text-sm text-red-600">
                  {r.stock === 0 ? "Sold out. Remove it to continue." : `Only ${r.stock} left. Lower the quantity.`}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit space-y-4 border border-gray-200 bg-gray-50 p-5 text-[#1E1E1E]">
        <h2 className="text-lg font-medium">Order summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>
              Subtotal ({count} item{count === 1 ? "" : "s"})
            </dt>
            <dd>{formatMoney(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-[#1E1E1E]/60">
            <dt>Shipping and tax</dt>
            <dd>At payment</dd>
          </div>
        </dl>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={pending || tooMany}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const result = await checkout(rows.map(({ variantId, quantity }) => ({ variantId, quantity })));
              if (result?.error) setError(result.error);
            });
          }}
          className="flex w-full items-center justify-center gap-2 bg-[#4A5DF9] px-6 py-4 font-medium text-white disabled:opacity-50"
        >
          <Lock className="size-4" />
          {pending ? "Please wait…" : "Checkout"}
        </button>
        <p className="text-center text-xs text-[#1E1E1E]/60">
          No account needed. Payment is handled securely by Stripe.
        </p>
        <p className="text-center text-xs text-[#1E1E1E]/60">
          Club member?{" "}
          <Link href="/account/login?redirect=/cart" className="text-[#4A5DF9] underline">
            Sign in
          </Link>{" "}
          to see the order in My orders.
        </p>
        <Link href="/shop" className="block text-center text-sm text-[#4A5DF9] underline">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
