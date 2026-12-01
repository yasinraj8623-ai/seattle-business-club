import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { CATEGORY_COLUMNS, PRODUCT_COLUMNS, sortCategories, type CategoryRow, type ProductRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import ProductForm from "../_components/ProductForm";
import { saveProduct } from "../actions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const db = await serverDb();
  const [productResult, categoryResult] = await Promise.all([
    db.from("products").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle().throwOnError(),
    db.from("categories").select(CATEGORY_COLUMNS).throwOnError(),
  ]);
  const product = productResult.data as unknown as ProductRow | null;
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit product</h1>
      <ProductForm
        action={saveProduct.bind(null, id)}
        categories={sortCategories((categoryResult.data ?? []) as unknown as CategoryRow[])}
        product={product}
        submitLabel="Save changes"
      />
    </div>
  );
}
