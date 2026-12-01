"use client";

import { useState, useTransition } from "react";
import CategorySelect from "@/components/admin/CategorySelect";
import { Button } from "@/components/ui/shadcn/button";
import { Input } from "@/components/ui/shadcn/input";
import { Label } from "@/components/ui/shadcn/label";
import { categoryChain } from "@/lib/catalog";
import type { CategoryRow } from "@/lib/shop";
import { saveCategory } from "../actions";

type Props = {
  categories: CategoryRow[];
  category?: CategoryRow; // editing this one
  parentId?: string | null; // a new subcategory of this one: the parent is fixed
  onSaved?: () => void;
};

/** Without a category it adds one, in a single row. With one it edits, stacked. */
export default function CategoryForm({ categories, category, parentId, onSaved }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [version, setVersion] = useState(0); // remounts the fields after adding
  const stacked = !!category || parentId !== undefined;

  // A category can't go under itself or its own descendants.
  const parents = categories.filter((c) => !category || !c.path.startsWith(category.path));

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveCategory(category?.id ?? null, data);
      if (!result.ok) return setError(result.error);
      setVersion((v) => v + 1);
      onSaved?.();
    });
  }

  return (
    <form
      key={version}
      onSubmit={onSubmit}
      className={stacked ? "space-y-4" : "flex flex-wrap items-center gap-2 border bg-white p-4"}
    >
      {stacked && <Label htmlFor="category-name">Name</Label>}
      <Input
        id={stacked ? "category-name" : undefined}
        name="name"
        defaultValue={category?.name}
        placeholder="New category name"
        aria-label="Category name"
        required
        className={stacked ? undefined : "max-w-xs"}
      />
      {category && (
        <div className="space-y-1.5">
          <Label htmlFor="category-slug">Address (slug)</Label>
          <Input id="category-slug" name="slug" defaultValue={category.slug} />
          <p className="text-xs text-gray-500">Changing it changes the collection&rsquo;s web address.</p>
        </div>
      )}
      {parentId ? (
        // Adding a subcategory: shown, not changeable. It can be moved later with Edit.
        <div className="space-y-1.5">
          <Label htmlFor="category-parent">Parent</Label>
          <input type="hidden" name="parentId" value={parentId} />
          <Input
            id="category-parent"
            value={categoryChain(categories, parentId)
              .map((c) => c.name)
              .join(" / ")}
            disabled
            readOnly
          />
        </div>
      ) : (
        <div className={stacked ? undefined : "w-64"}>
          <CategorySelect
            name="parentId"
            categories={parents}
            noneLabel="No parent (top level)"
            defaultValue={category?.parentId}
          />
        </div>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : category ? "Save changes" : "Add"}
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
