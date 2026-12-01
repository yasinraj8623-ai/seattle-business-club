import "server-only";
import { cache } from "react";
import { publicDb } from "@/lib/supabase/public";
import { CATEGORY_COLUMNS, PRODUCT_COLUMNS, sortCategories, type CategoryRow, type ProductRow } from "@/lib/shop";

export const getCategories = cache(async () => {
  const { data } = await publicDb().from("categories").select(CATEGORY_COLUMNS).throwOnError();
  return sortCategories((data ?? []) as unknown as CategoryRow[]);
});

/** Published products, newest first. Pass category ids to limit them. */
export async function getProducts(categoryIds?: string[]) {
  let query = publicDb().from("products").select(PRODUCT_COLUMNS).eq("published", true);
  if (categoryIds) query = query.in("category_id", categoryIds);
  const { data } = await query.order("created_at", { ascending: false }).throwOnError();
  return (data ?? []) as unknown as ProductRow[];
}
