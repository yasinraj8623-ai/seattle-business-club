"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Folder, MoreHorizontal } from "lucide-react";
import ConfirmDelete from "@/components/admin/ConfirmDelete";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/shadcn/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/shadcn/sheet";
import type { CategoryRow } from "@/lib/shop";
import { deleteCategory } from "../actions";
import CategoryForm from "./CategoryForm";

type Panel = { kind: "edit" | "child" | "delete"; category: CategoryRow } | null;

export default function CategoryTree({ categories }: { categories: CategoryRow[] }) {
  const [closed, setClosed] = useState<Set<string>>(new Set()); // everything starts open
  const [panel, setPanel] = useState<Panel>(null);
  const close = () => setPanel(null);

  const toggle = (id: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const rows = (parentId: string | null, depth: number): React.ReactNode =>
    categories
      .filter((c) => c.parentId === parentId)
      .map((c) => {
        const children = categories.filter((child) => child.parentId === c.id).length;
        const open = !closed.has(c.id);

        return (
          <li key={c.id}>
            <div
              className="flex min-h-14 items-center gap-2 border-b pr-3 hover:bg-gray-50"
              style={{ paddingLeft: 12 + depth * 28 }}
            >
              {children ? (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={`${open ? "Close" : "Open"} ${c.name}`}
                  onClick={() => toggle(c.id)}
                  className="flex size-7 shrink-0 items-center justify-center text-gray-500 hover:text-gray-900"
                >
                  {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                </button>
              ) : (
                <span className="size-7 shrink-0" />
              )}
              <Folder className="size-4.5 shrink-0 text-gray-500" />
              <span className="truncate text-sm font-medium">{c.name}</span>
              <span className="truncate text-xs text-gray-500">/{c.slug}</span>

              <span className="ml-auto whitespace-nowrap text-xs text-gray-500">
                {children > 0 && `${children} subcategor${children === 1 ? "y" : "ies"}`}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Actions for ${c.name}`}
                  className="flex size-8 shrink-0 items-center justify-center hover:bg-gray-200"
                >
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem onClick={() => setPanel({ kind: "edit", category: c })}>Edit</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPanel({ kind: "child", category: c })}>
                    Add subcategory
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => setPanel({ kind: "delete", category: c })}>
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            {children > 0 && open && <ul>{rows(c.id, depth + 1)}</ul>}
          </li>
        );
      });

  return (
    <>
      <ul className="border border-b-0 bg-white">
        {rows(null, 0)}
        {categories.length === 0 && (
          <li className="border-b p-6 text-center text-sm text-gray-500">No categories yet.</li>
        )}
      </ul>

      <Sheet open={panel?.kind === "edit" || panel?.kind === "child"} onOpenChange={(open) => !open && close()}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle>
              {panel?.kind === "edit" ? `Edit ${panel.category.name}` : `New subcategory in ${panel?.category.name}`}
            </SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto p-4">
            {panel?.kind === "edit" && (
              <CategoryForm key={panel.category.id} categories={categories} category={panel.category} onSaved={close} />
            )}
            {panel?.kind === "child" && (
              <CategoryForm key={panel.category.id} categories={categories} parentId={panel.category.id} onSaved={close} />
            )}
          </div>
        </SheetContent>
      </Sheet>

      {panel?.kind === "delete" && (
        <ConfirmDelete
          key={panel.category.id}
          title={`Delete the category "${panel.category.name}"?`}
          action={() => deleteCategory(panel.category.id)}
          open
          onClose={close}
        />
      )}
    </>
  );
}
