"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { formatMoney, type VariantRow } from "@/lib/shop";

/** A product row that opens to list its variants. The row's own content comes in as children. */
export default function ProductItem({ variants, children }: { variants: VariantRow[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="text-sm">
      <div className="flex flex-wrap items-center gap-4 p-3">
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Hide variants" : "Show variants"}
          onClick={() => setOpen(!open)}
          className="flex size-7 items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
        {children}
      </div>

      {open && (
        <div className="overflow-x-auto border-t bg-gray-50 px-3 py-2 sm:pl-14">
          <table className="w-full min-w-md text-left">
            <thead className="text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {["Variant", "SKU", "Price", "Stock"].map((h) => (
                  <th key={h} className="py-1.5 pr-4 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.id} className="border-t border-gray-200">
                  <td className="py-2 pr-4">
                    <span className="flex items-center gap-2">
                      {v.colorCode && (
                        <span className="size-3.5 rounded-full border border-black/20" style={{ backgroundColor: v.colorCode }} />
                      )}
                      {v.name || "Single variant"}
                    </span>
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs">{v.sku ?? "—"}</td>
                  <td className="py-2 pr-4">{formatMoney(v.priceCents)}</td>
                  <td className={`py-2 pr-4 ${v.stock === 0 ? "text-red-600" : ""}`}>{v.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </li>
  );
}
