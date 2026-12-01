"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { slugify } from "@/lib/blog";
import { serverDb } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(1).max(255),
  parentId: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
  slug: z.string().trim().max(255).optional(),
});

type Result = { ok: true } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  invalid: "Enter a name.",
  duplicate: "A category with this name already exists at that level.",
  cycle: "A category can't be moved inside itself.",
  used: "Remove or move its products and subcategories first.",
  failed: "Something went wrong. Try again.",
};

function refresh() {
  revalidatePath("/shop");
  revalidatePath("/admin/categories");
}

export async function saveCategory(id: string | null, formData: FormData): Promise<Result> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || (id && !z.uuid().safeParse(id).success)) return { ok: false, error: MESSAGES.invalid };

  const { name, parentId, slug } = parsed.data;
  const values = {
    name,
    parent_id: parentId,
    // An empty or missing address is made from the name.
    slug: slugify(slug || name) || `category-${Date.now().toString(36)}`,
  };

  const db = await serverDb();
  const { error } = id
    ? await db.from("categories").update(values).eq("id", id)
    : await db.from("categories").insert(values);
  if (error) {
    if (error.code === "23505") return { ok: false, error: MESSAGES.duplicate };
    if (error.message.includes("CATEGORY_CYCLE")) return { ok: false, error: MESSAGES.cycle };
    console.error("saveCategory failed", error);
    return { ok: false, error: MESSAGES.failed };
  }

  refresh();
  return { ok: true };
}

// Returns a result instead of redirecting, so the confirm dialog can show the reason and close properly.
export async function deleteCategory(id: string): Promise<Result> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: MESSAGES.failed };

  const db = await serverDb();
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") return { ok: false, error: MESSAGES.used };
    console.error("deleteCategory failed", error);
    return { ok: false, error: MESSAGES.failed };
  }

  refresh();
  return { ok: true };
}
