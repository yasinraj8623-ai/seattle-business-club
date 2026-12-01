"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/lib/cart";
import { formatMoney, sortVariants, type ProductRow } from "@/lib/shop";

export default function ProductView({ product }: { product: ProductRow }) {
  const variants = sortVariants(product.variants);
  const [selected, setSelected] = useState(variants.find((v) => v.stock > 0) ?? variants[0]);
  const [image, setImage] = useState(selected?.image ?? product.images[0]);
  const [added, setAdded] = useState(false);

  // Only the choices this product really has; a single variant shows none.
  const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];
  const colors = unique(variants.map((v) => v.color));
  const sizes = unique(variants.map((v) => v.size));

  const find = (color: string | null, size: string | null) => variants.find((v) => v.color === color && v.size === size);

  // Keep the other choice when possible; otherwise jump to one that is in stock.
  function pick(field: "color" | "size", value: string) {
    const other = field === "color" ? "size" : "color";
    const matches = variants.filter((v) => v[field] === value);
    const next =
      matches.find((v) => v[other] === selected?.[other] && v.stock > 0) ??
      matches.find((v) => v.stock > 0) ??
      matches[0];
    if (next) {
      setSelected(next);
      if (next.image) setImage(next.image);
    }
    setAdded(false);
  }

  const choices = (field: "color" | "size", label: string, values: string[]) =>
    values.length > 0 && (
      <div className="space-y-2">
        <p className="text-sm text-[#1E1E1E]">
          {label}: <span className="font-medium">{selected?.[field]}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {values.map((value) => {
            const combo =
              field === "color" ? find(value, selected?.size ?? null) : find(selected?.color ?? null, value);
            const soldOut = !variants.some((v) => v[field] === value && v.stock > 0);
            const active = selected?.[field] === value;
            // Color choices with a code are round swatches; the name is shown above and read to screen readers.
            const code = field === "color" ? variants.find((v) => v.color === value && v.colorCode)?.colorCode : null;
            if (code) {
              return (
                <button
                  key={value}
                  type="button"
                  disabled={soldOut}
                  aria-pressed={active}
                  aria-label={soldOut ? `${value}, sold out` : value}
                  title={value}
                  onClick={() => pick(field, value)}
                  className={`size-10 rounded-full border border-black/20 ring-offset-2 disabled:cursor-not-allowed disabled:opacity-30 ${active ? "ring-2 ring-[#4A5DF9]" : ""} ${!soldOut && !combo?.stock ? "opacity-60" : ""}`}
                  style={{ backgroundColor: code }}
                />
              );
            }
            return (
              <button
                key={value}
                type="button"
                disabled={soldOut}
                aria-pressed={active}
                onClick={() => pick(field, value)}
                className={`min-w-14 border px-4 py-2 text-sm text-[#1E1E1E] disabled:line-through disabled:opacity-40 ${active ? "border-[#4A5DF9] ring-1 ring-[#4A5DF9]" : "border-gray-300"} ${!soldOut && !combo?.stock ? "opacity-60" : ""}`}
              >
                {value}
              </button>
            );
          })}
        </div>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="relative aspect-square overflow-hidden rounded-xs bg-gray-100">
          <Image src={image} alt={product.name} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        {product.images.length > 1 && (
          <div className="flex flex-wrap gap-3">
            {product.images.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => setImage(url)}
                aria-label={`Show image ${i + 1}`}
                className={`relative size-20 overflow-hidden border ${url === image ? "border-[#4A5DF9]" : "border-gray-200"}`}
              >
                <Image src={url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <h1 className="font-outfit text-3xl font-medium text-[#1E1E1E] md:text-4xl">{product.name}</h1>
        {selected && <p className="text-2xl text-[#1E1E1E]">{formatMoney(selected.priceCents)}</p>}
        <p className="whitespace-pre-line leading-[150%] text-[#1E1E1E]/70">{product.description}</p>

        {choices("color", "Color", colors)}
        {choices("size", "Size", sizes)}

        {selected?.sku && <p className="text-xs text-[#1E1E1E]/60">SKU: {selected.sku}</p>}

        <button
          type="button"
          disabled={!selected || selected.stock === 0}
          onClick={() => {
            addToCart(selected.id);
            setAdded(true);
          }}
          className="w-full bg-[#4A5DF9] px-6 py-4 font-medium text-white disabled:opacity-50"
        >
          {selected && selected.stock > 0 ? "Add to cart" : "Sold out"}
        </button>
        {added && (
          <p role="status" className="text-sm text-green-700">
            Added.{" "}
            <Link href="/cart" className="underline">
              View cart
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
