"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SORTS, type Filters } from "@/lib/catalog";

type Options = { colors: { name: string; code: string | null; count: number }[]; sizes: string[] };

const field = "w-full border border-gray-300 bg-white px-3 py-2 text-sm text-[#1E1E1E]";
const heading = "text-xs font-semibold uppercase tracking-wide text-[#1E1E1E]/60";
const section = "border-t border-gray-200 py-5";

// Filters live in the address, so a filtered list can be shared and survives going back.
export default function FilterBar({ options, filters }: { options: Options; filters: Filters }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false); // small screens only

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    next.delete("page"); // a new filter starts from the first page
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  const toggle = (key: "color" | "size", selected: string[], value: string) =>
    update({ [key]: (selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]).join(",") });

  const active =
    filters.colors.length + filters.sizes.length + (filters.inStock ? 1 : 0) + (filters.min ?? filters.max ?? null ? 1 : 0);

  return (
    <aside aria-busy={pending} className="h-fit space-y-5">
      <label className="block space-y-1.5">
        <span className={heading}>Sort by</span>
        <select
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
          className={field}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>

      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${field} lg:hidden`}>
        Filters{active ? ` (${active})` : ""} {open ? "▴" : "▾"}
      </button>

      <div className={`${open ? "block" : "hidden"} lg:block`}>
        {options.colors.length > 0 && (
          <fieldset className={section}>
            {/* floated so the legend sits inside the section's spacing, not on its border */}
            <legend className={`${heading} float-left mb-3 w-full`}>Color</legend>
            <ul className="clear-both">
              {options.colors.map((c) => {
                const on = filters.colors.includes(c.name);
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle("color", filters.colors, c.name)}
                      className="group flex w-full items-center gap-3 py-1.5 text-left text-sm text-[#1E1E1E]"
                    >
                      <span
                        aria-hidden
                        className={`size-5 shrink-0 rounded-full border border-black/20 ring-offset-2 ${on ? "ring-2 ring-[#4A5DF9]" : "group-hover:ring-1 group-hover:ring-gray-400"}`}
                        style={{ backgroundColor: c.code ?? "#e5e7eb" }}
                      />
                      <span className={on ? "font-semibold" : undefined}>{c.name}</span>
                      <span className="ml-auto text-xs text-[#1E1E1E]/40">{c.count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}

        {options.sizes.length > 0 && (
          <fieldset className={section}>
            <legend className={`${heading} float-left mb-3 w-full`}>Size</legend>
            <div className="clear-both grid grid-cols-4 gap-2">
              {options.sizes.map((size) => {
                const on = filters.sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle("size", filters.sizes, size)}
                    className={`h-10 whitespace-nowrap border text-sm transition-colors ${on ? "border-[#4A5DF9] bg-[#4A5DF9] text-white" : "border-gray-300 text-[#1E1E1E] hover:border-[#1E1E1E]"}`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* keyed by the values, so clearing the filters empties the boxes */}
        <form
          key={`${filters.min}-${filters.max}`}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            update({ min: String(data.get("min") ?? ""), max: String(data.get("max") ?? "") });
          }}
          className={`${section} space-y-3`}
        >
          <p className={heading}>Price (USD)</p>
          <div className="flex items-center gap-2">
            <input name="min" type="number" min={0} defaultValue={filters.min ?? ""} placeholder="Min" aria-label="Lowest price" className={field} />
            <input name="max" type="number" min={0} defaultValue={filters.max ?? ""} placeholder="Max" aria-label="Highest price" className={field} />
            <button className="border border-gray-300 px-3 py-2 text-sm text-[#1E1E1E]">Go</button>
          </div>
        </form>

        <label className={`${section} flex items-center gap-2 text-sm text-[#1E1E1E]`}>
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => update({ stock: e.target.checked ? "1" : "" })}
            className="size-4"
          />
          In stock only
        </label>

        {(active > 0 || filters.min !== null || filters.max !== null) && (
          <button
            type="button"
            onClick={() => update({ color: "", size: "", min: "", max: "", stock: "" })}
            className="text-sm text-[#4A5DF9] underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </aside>
  );
}
