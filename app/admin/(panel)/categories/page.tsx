import { requireAdmin } from "@/lib/admin-auth";
import { CATEGORY_COLUMNS, sortCategories, type CategoryRow } from "@/lib/shop";
import { serverDb } from "@/lib/supabase/server";
import CategoryForm from "./_components/CategoryForm";
import CategoryTree from "./_components/CategoryTree";

export default async function CategoriesPage() {
  await requireAdmin();

  const db = await serverDb();
  const { data } = await db.from("categories").select(CATEGORY_COLUMNS).throwOnError();
  const categories = sortCategories((data ?? []) as unknown as CategoryRow[]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Categories</h1>
        <p className="text-sm text-gray-500">{categories.length} total</p>
      </div>
      <CategoryForm categories={categories} />
      <CategoryTree categories={categories} />
    </div>
  );
}
