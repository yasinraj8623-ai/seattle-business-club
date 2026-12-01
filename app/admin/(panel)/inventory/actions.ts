"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { serverDb } from "@/lib/supabase/server";

export type StockResult = { ok: true; stock: number } | { ok: false; error: string; stock?: number };

const schema = z.object({
  id: z.uuid(),
  expected: z.number().int().min(0),
  next: z.number().int().min(0).max(999_999),
});

/**
 * Saves a new stock number only if it is still what the admin was looking at. Checkout reserves stock
 * at any moment, so writing blindly could bring back units that were just sold.
 */
export async function setStock(id: string, expected: number, next: number): Promise<StockResult> {
  await requireAdmin();
  const parsed = schema.safeParse({ id, expected, next });
  if (!parsed.success) return { ok: false, error: "Stock must be a whole number, 0 or more." };

  try {
    const db = await serverDb();
    const { data } = await db
      .from("product_variants")
      .update({ stock: next })
      .eq("id", id)
      .eq("stock", expected)
      .select("stock")
      .throwOnError();

    if (!data?.length) {
      const { data: current } = await db.from("product_variants").select("stock").eq("id", id).maybeSingle().throwOnError();
      if (!current) return { ok: false, error: "This variant no longer exists." };
      return {
        ok: false,
        stock: current.stock,
        error: `Not saved: stock changed to ${current.stock} while you were editing. Check and save again.`,
      };
    }
  } catch (err) {
    console.error("setStock failed", err);
    return { ok: false, error: "Could not save. Try again." };
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  return { ok: true, stock: next };
}
