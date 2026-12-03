import Link from "next/link";
import ConfirmDelete from "@/components/admin/ConfirmDelete";
import ProductItem from "./_components/ProductItem";
import ListPagination from "@/components/ListPagination";
import { pageHref, pageParam, paging } from "@/lib/paging";
import { Badge } from "@/components/ui/shadcn/badge";
import { Button } from "@/components/ui/shadcn/button";
import { requireAdmin } from "@/lib/admin-auth";
import { formatMoney, PRODUCT_COLUMNS, sortVariants, type ProductRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import { deleteProduct } from "./actions";

const PAGE_SIZE = 20;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const db = await serverDb();
  const { count } = await db.from("products").select("id", { count: "exact", head: true }).throwOnError();
  const { page, totalPages, from, to } = paging(pageParam(params.page), count ?? 0, PAGE_SIZE);
  const { data } = await db
    .from("products")
    .select(PRODUCT_COLUMNS)
    .order("created_at", { ascending: false })
    .range(from, to)
    .throwOnError();
  const rows = (data ?? []) as unknown as ProductRow[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Button render={<Link href="/admin/products/new" />}>New product</Button>
      </div>
      <ul className="divide-y border bg-white">
        {rows.map((p) => (
          <ProductItem key={p.id} variants={sortVariants(p.variants)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.images[0]} alt="" className="size-14 object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.name}</p>
              <p className="text-xs text-gray-500">
                {p.variants.length ? `from ${formatMoney(Math.min(...p.variants.map((v) => v.priceCents)))}` : "—"} ·{" "}
                {p.variants.reduce((n, v) => n + v.stock, 0)} in stock
              </p>
            </div>
            <Badge variant={p.published ? "default" : "secondary"}>{p.published ? "On sale" : "Draft"}</Badge>
            <Button variant="outline" size="sm" render={<Link href={`/admin/products/${p.id}`} />}>
              Edit
            </Button>
            <ConfirmDelete title={`Delete "${p.name}"?`} action={deleteProduct.bind(null, p.id)} />
          </ProductItem>
        ))}
        {rows.length === 0 && <li className="p-6 text-center text-sm text-gray-500">No products yet.</li>}
      </ul>
      <ListPagination page={page} totalPages={totalPages} hrefFor={(p) => pageHref("/admin/products", params, p)} />
    </div>
  );
}
