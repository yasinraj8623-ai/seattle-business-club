import { requireAdmin } from "@/lib/admin-auth";
import { CATEGORY_COLUMNS, sortCategories, type CategoryRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import ProductForm from "../_components/ProductForm";
import { saveProduct } from "../actions";

export default async function NewProductPage() {
  await requireAdmin();
  const db = await serverDb();
  const { data } = await db.from("categories").select(CATEGORY_COLUMNS).throwOnError();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">New product</h1>
      <ProductForm
        action={saveProduct.bind(null, null)}
        categories={sortCategories((data ?? []) as unknown as CategoryRow[])}
        submitLabel="Create product"
      />
    </div>
  );
}
