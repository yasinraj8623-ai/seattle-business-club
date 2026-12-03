"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/shadcn/badge";
import { Input } from "@/components/ui/shadcn/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/shadcn/table";
import StockUpdate from "./StockUpdate";
import ListPagination from "@/components/ListPagination";

const PRODUCTS_PER_PAGE = 20;

export const LOW_STOCK = 5;

export type InventoryRow = {
  id: string;
  productId: string;
  product: string;
  published: boolean;
  image: string | null;
  variant: string; // "" for a single variant
  colorCode: string | null;
  sku: string | null;
  stock: number;
};

const FILTERS = [
  { value: "all", label: "All", test: () => true },
  { value: "low", label: "Low stock", test: (stock: number) => stock > 0 && stock <= LOW_STOCK },
  { value: "out", label: "Sold out", test: (stock: number) => stock === 0 },
] as const;

function StatusBadge({ stock }: { stock: number }) {
  return (
    <Badge
      variant="outline"
      className={
        stock === 0
          ? "border-red-200 bg-red-50 text-red-800"
          : stock <= LOW_STOCK
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-green-200 bg-green-50 text-green-800"
      }
    >
      {stock === 0 ? "Sold out" : stock <= LOW_STOCK ? "Low" : "In stock"}
    </Badge>
  );
}

export default function InventoryTable({ initialRows }: { initialRows: InventoryRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [toggled, setToggled] = useState<Set<string>>(new Set()); // products the admin opened or closed
  const [page, setPage] = useState(1);

  const active = FILTERS.find((f) => f.value === filter)!;
  const term = search.trim().toLowerCase();
  const shown = rows.filter(
    (r) => active.test(r.stock) && (!term || `${r.product} ${r.variant} ${r.sku ?? ""}`.toLowerCase().includes(term)),
  );

  // One entry per product, listing only the variants that match.
  const allGroups = [...new Set(shown.map((r) => r.productId))].map((id) => ({
    id,
    matching: shown.filter((r) => r.productId === id),
    all: rows.filter((r) => r.productId === id),
  }));

  const totalPages = Math.max(1, Math.ceil(allGroups.length / PRODUCTS_PER_PAGE));
  const current = Math.min(page, totalPages);
  const groups = allGroups.slice((current - 1) * PRODUCTS_PER_PAGE, current * PRODUCTS_PER_PAGE);

  // Searching or filtering opens the results; clicking a product flips that.
  const narrowed = filter !== "all" || term !== "";
  const isOpen = (id: string) => toggled.has(id) !== narrowed;
  const toggle = (id: string) =>
    setToggled((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 border-b">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => {
                setFilter(f.value);
                setToggled(new Set());
                setPage(1);
              }}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium ${filter === f.value ? "border-[#4A5DF9] text-[#4A5DF9]" : "border-transparent text-gray-500 hover:text-gray-900"}`}
            >
              {f.label}
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {rows.filter((r) => f.test(r.stock)).length}
              </span>
            </button>
          ))}
        </div>
        <Input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setToggled(new Set());
            setPage(1);
          }}
          placeholder="Search product or SKU"
          aria-label="Search product or SKU"
          className="w-64 bg-white"
        />
      </div>

      <div className="overflow-x-auto border border-gray-200 bg-white">
        <Table className="min-w-200">
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="px-4">Product / variant</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead className="w-16 pr-4 text-right">
                <span className="sr-only">Update</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map(({ id, matching, all }) => {
              const first = all[0];
              const open = isOpen(id);
              const out = all.filter((r) => r.stock === 0).length;
              const low = all.filter((r) => r.stock > 0 && r.stock <= LOW_STOCK).length;
              const units = all.reduce((n, r) => n + r.stock, 0);

              return (
                <Fragment key={id}>
                  <TableRow>
                    <TableCell className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-label={`${open ? "Hide" : "Show"} variants of ${first.product}`}
                          onClick={() => toggle(id)}
                          className="flex size-7 shrink-0 items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                        >
                          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </button>
                        {first.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={first.image} alt="" className="size-10 shrink-0 border object-cover" />
                        )}
                        <div>
                          <Link href={`/admin/products/${id}`} className="text-sm font-medium hover:underline">
                            {first.product}
                          </Link>
                          <p className="text-xs text-gray-500">
                            {all.length} variant{all.length === 1 ? "" : "s"}
                            {!first.published && " · Draft"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell />
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {out > 0 && (
                          <Badge variant="outline" className="border-red-200 bg-red-50 text-red-800">
                            {out} sold out
                          </Badge>
                        )}
                        {low > 0 && (
                          <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
                            {low} low
                          </Badge>
                        )}
                        {!out && !low && <StatusBadge stock={units} />}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{units} units</TableCell>
                    <TableCell />
                  </TableRow>

                  {open &&
                    matching.map((r) => (
                      <TableRow key={r.id} className="bg-gray-50/70">
                        <TableCell className="py-2 pl-24 text-sm">
                          <span className="flex items-center gap-2">
                            {r.colorCode && (
                              <span
                                className="size-3.5 rounded-full border border-black/20"
                                style={{ backgroundColor: r.colorCode }}
                              />
                            )}
                            {r.variant || "Single variant"}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{r.sku ?? "—"}</TableCell>
                        <TableCell>
                          <StatusBadge stock={r.stock} />
                        </TableCell>
                        <TableCell className="text-sm font-medium tabular-nums">{r.stock}</TableCell>
                        <TableCell className="pr-4 text-right">
                          <StockUpdate
                            id={r.id}
                            name={`${r.product} · ${r.variant || "Single variant"}`}
                            sku={r.sku}
                            stock={r.stock}
                            onSaved={(stock) =>
                              setRows((list) => list.map((x) => (x.id === r.id ? { ...x, stock } : x)))
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                </Fragment>
              );
            })}
            {groups.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-sm text-gray-500">
                  Nothing matches.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <ListPagination page={current} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}
