"use client";

import { useState } from "react";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { sortVariants, type VariantRow } from "@/lib/shop";

type Values = { id?: string; sku: string; price: string; stock: string };

const keyOf = (color: string, size: string) => `${color}\u0000${size}`.toLowerCase();

// A starting point for common names; the admin can pick the exact shade.
const COMMON: Record<string, string> = {
  black: "#111111",
  white: "#ffffff",
  grey: "#8a8a8a",
  gray: "#8a8a8a",
  navy: "#1b2a4a",
  blue: "#1e4fd8",
  red: "#c62828",
  green: "#2e7d32",
  yellow: "#f2c200",
  orange: "#ef6c00",
  pink: "#e91e63",
  purple: "#6a1b9a",
  brown: "#6d4c41",
  cream: "#ede6d3",
  beige: "#d9c8a9",
};
const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

// "Red, Blue" → ["Red", "Blue"], without blanks or repeats.
const list = (text: string) => [
  ...new Map(
    text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => [s.toLowerCase(), s]),
  ).values(),
];

/**
 * Type colors and/or sizes and every combination gets a price and stock row.
 * Leave both empty for a product with a single variant. The result is posted as the "variants" field.
 */
export default function VariantEditor({ variants = [], images }: { variants?: VariantRow[]; images: string[] }) {
  const existing = sortVariants(variants);
  const [colors, setColors] = useState(() => list(existing.map((v) => v.color ?? "").join(",")).join(", "));
  const [sizes, setSizes] = useState(() => list(existing.map((v) => v.size ?? "").join(",")).join(", "));
  const [values, setValues] = useState<Record<string, Values>>(() =>
    Object.fromEntries(
      existing.map((v) => [
        keyOf(v.color ?? "", v.size ?? ""),
        { id: v.id, sku: v.sku ?? "", price: String(v.priceCents / 100), stock: String(v.stock) },
      ]),
    ),
  );

  const [codes, setCodes] = useState<Record<string, string>>(() =>
    Object.fromEntries(existing.flatMap((v) => (v.color && v.colorCode ? [[v.color.toLowerCase(), v.colorCode]] : []))),
  );
  const codeOf = (color: string) => codes[color.toLowerCase()] ?? COMMON[color.toLowerCase()] ?? "#cccccc";
  const setCode = (color: string, value: string) => setCodes((all) => ({ ...all, [color.toLowerCase()]: value }));

  const [photos, setPhotos] = useState<Record<string, string>>(() =>
    Object.fromEntries(existing.flatMap((v) => (v.color && v.image ? [[v.color.toLowerCase(), v.image]] : []))),
  );
  const photoOf = (color: string) => {
    const url = photos[color.toLowerCase()] ?? "";
    return images.includes(url) ? url : ""; // a removed photo is forgotten
  };

  const colorList = list(colors);
  const sizeList = list(sizes);
  const single = !colorList.length && !sizeList.length;

  // New combinations start with the first price already entered, and no stock.
  const defaultPrice = Object.values(values).find((v) => v.price)?.price ?? "";
  const rows = (colorList.length ? colorList : [""]).flatMap((color) =>
    (sizeList.length ? sizeList : [""]).map((size) => {
      const key = keyOf(color, size);
      return { key, color, size, ...(values[key] ?? { sku: "", price: defaultPrice, stock: "0" }) };
    }),
  );

  const change = (key: string, field: "sku" | "price" | "stock", value: string) =>
    setValues((all) => ({
      ...all,
      [key]: { ...(all[key] ?? { sku: "", price: defaultPrice, stock: "0" }), [field]: value },
    }));

  // Fills only the empty SKUs, from the product name, color and size: CLUB-TEE-BLUE-M
  function fillSkus() {
    const code = (text: string) =>
      text
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const product = code(document.querySelector<HTMLInputElement>("#name")?.value ?? "") || "ITEM";
    setValues((all) => ({
      ...all,
      ...Object.fromEntries(
        rows.map(({ key, color, size, id, sku, price, stock }) => [
          key,
          { id, price, stock, sku: sku || [product, code(color), code(size)].filter(Boolean).join("-").slice(0, 64) },
        ]),
      ),
    }));
  }

  const sku = (row: (typeof rows)[number], label: string) => (
    <Input
      value={row.sku}
      onChange={(e) => change(row.key, "sku", e.target.value.toUpperCase())}
      placeholder="SKU"
      aria-label={label}
      className="font-mono"
    />
  );
  const price = (row: (typeof rows)[number], label: string) => (
    <Input
      value={row.price}
      onChange={(e) => change(row.key, "price", e.target.value)}
      inputMode="decimal"
      placeholder="Price"
      aria-label={label}
    />
  );
  const stock = (row: (typeof rows)[number], label: string) => (
    <Input
      value={row.stock}
      onChange={(e) => change(row.key, "stock", e.target.value)}
      inputMode="numeric"
      aria-label={label}
    />
  );

  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">Variants, price and stock</legend>
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(
          rows.map(({ id, color, size, sku, price, stock }) => ({
            id,
            sku,
            color,
            colorCode: color ? codeOf(color) : "",
            image: color ? photoOf(color) : "",
            size,
            price,
            stock,
          })),
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="colors">Colors (optional, separate with commas)</Label>
          <Input id="colors" value={colors} onChange={(e) => setColors(e.target.value)} placeholder="Blue, Cream" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sizes">Sizes (optional, separate with commas)</Label>
          <Input id="sizes" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="S, M, L, XL" />
        </div>
      </div>

      {colorList.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-gray-500">Swatch colors</p>
          <div className="flex flex-wrap gap-4">
            {colorList.map((color) => (
              <div key={color.toLowerCase()} className="flex items-center gap-2">
                <input
                  type="color"
                  value={isHex(codeOf(color)) ? codeOf(color).toLowerCase() : "#cccccc"}
                  onChange={(e) => setCode(color, e.target.value)}
                  aria-label={`Pick the color for ${color}`}
                  className="size-8 cursor-pointer border bg-white p-0.5"
                />
                <span className="text-sm">{color}</span>
                <Input
                  value={codeOf(color)}
                  onChange={(e) => setCode(color, e.target.value.trim())}
                  maxLength={7}
                  aria-label={`Color code for ${color}`}
                  aria-invalid={!isHex(codeOf(color))}
                  className="w-24 font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {colorList.length > 0 && images.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Photo shown for each color (click again to unset)
          </p>
          {colorList.map((color) => (
            <div key={color.toLowerCase()} className="flex flex-wrap items-center gap-2">
              <span className="w-20 truncate text-sm">{color}</span>
              {images.map((url, i) => {
                const on = photoOf(color) === url;
                return (
                  <button
                    key={url}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Use photo ${i + 1} for ${color}`}
                    onClick={() => setPhotos((all) => ({ ...all, [color.toLowerCase()]: on ? "" : url }))}
                    className={`size-14 overflow-hidden border ${on ? "border-[#4A5DF9] ring-2 ring-[#4A5DF9]" : "border-gray-200 opacity-60"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="size-full object-cover" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {single ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm">
            <span>SKU (optional)</span>
            {sku(rows[0], "SKU")}
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Price (USD)</span>
            {price(rows[0], "Price")}
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Stock</span>
            {stock(rows[0], "Stock")}
          </label>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_12rem_7rem_5rem] gap-2 text-xs uppercase tracking-wide text-gray-500">
            <span>Variant</span>
            <span>SKU</span>
            <span>Price (USD)</span>
            <span>Stock</span>
          </div>
          {rows.map((row) => {
            const name = [row.color, row.size].filter(Boolean).join(" / ");
            return (
              <div key={row.key} className="grid grid-cols-[1fr_12rem_7rem_5rem] items-center gap-2">
                <span className="text-sm">{name}</span>
                {sku(row, `SKU for ${name}`)}
                {price(row, `Price for ${name}`)}
                {stock(row, `Stock for ${name}`)}
              </div>
            );
          })}
          <p className="text-xs text-gray-500">A combination you don&rsquo;t sell: leave its stock at 0.</p>
        </div>
      )}
      <button type="button" onClick={fillSkus} className="text-sm text-[#4A5DF9] underline">
        Fill empty SKUs automatically
      </button>
    </fieldset>
  );
}
