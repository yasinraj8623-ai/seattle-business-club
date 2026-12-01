"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/shadcn/select";
import type { CategoryRow } from "@/lib/shop";

type Props = {
  name: string;
  categories: CategoryRow[]; // already in tree order
  noneLabel: string;
  defaultValue?: string | null;
  className?: string;
  id?: string;
};

/** Category picker showing the tree: subcategories are indented with ↳. */
export default function CategorySelect({ name, categories, noneLabel, defaultValue, className, id }: Props) {
  // "items" lets the closed box show the label rather than the id.
  const items = [{ value: "", label: noneLabel }, ...categories.map((c) => ({ value: c.id, label: c.name }))];

  return (
    <Select name={name} defaultValue={defaultValue ?? ""} items={items}>
      <SelectTrigger id={id} className={`w-full min-w-56 bg-white text-sm ${className ?? ""}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-80">
        <SelectItem value="" className="py-2.5 text-sm">
          {noneLabel}
        </SelectItem>
        {categories.map((c) => (
          <SelectItem key={c.id} value={c.id} className="py-2.5 text-sm">
            <span style={{ paddingLeft: c.depth * 14 }}>
              {c.depth > 0 && <span aria-hidden>↳ </span>}
              {c.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
