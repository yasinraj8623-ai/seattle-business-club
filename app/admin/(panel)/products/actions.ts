"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { slugify } from "@/lib/blog";
import { deleteImage } from "@/lib/storage";
import { serverDb } from "@/lib/supabase/server";

export type ProductState = { ok: boolean; message?: string };

const variantSchema = z.object({
  id: z.uuid().optional(),
  color: z.string().trim().max(40),
  colorCode: z
    .string()
    .trim()
    .regex(/^(#[0-9a-fA-F]{6})?$/, "Color codes look like #1E3FAE"),
  size: z.string().trim().max(40),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .max(64)
    .regex(/^[A-Z0-9._-]*$/, "SKU: letters, numbers, dots, dashes and underscores only"),
  image: z.string().max(600),
  price: z.string().trim().regex(/^\d{1,6}(\.\d{1,2})?$/, "Prices must look like 25 or 12.50"),
  stock: z.string().trim().regex(/^\d{1,6}$/, "Stock must be a whole number"),
});

const json = <T extends z.ZodType>(inner: T) =>
  z.preprocess((s) => {
    try {
      return JSON.parse(String(s));
    } catch {
      return null;
    }
  }, inner);

const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  slug: z
    .string()
    .trim()
    .max(80)
    .refine((v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), "Slug: lowercase letters, numbers and hyphens"),
  description: z.string().trim().max(5000),
  categoryId: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
  images: json(z.array(z.string().max(600)).min(1, "Add at least one image").max(8)),
  variants: json(
    z
      .array(variantSchema)
      .min(1, "Add a price and stock")
      .max(100, "Too many color and size combinations")
      .refine(
        (l) => new Set(l.map((v) => `${v.color}|${v.size}`.toLowerCase())).size === l.length,
        "Colors and sizes must be different",
      )
      .refine((l) => {
        const skus = l.map((v) => v.sku).filter(Boolean);
        return new Set(skus).size === skus.length;
      }, "Each SKU can be used only once")
      .refine((l) => l.every((v) => Number(v.price) >= 0.5), "The lowest price Stripe accepts is $0.50"),
  ),
});

function refresh() {
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
}

export async function saveProduct(id: string | null, _prev: ProductState, formData: FormData): Promise<ProductState> {
  await requireAdmin();
  if (id && !z.uuid().safeParse(id).success) return { ok: false, message: "Invalid product." };

  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  const values = {
    name: d.name,
    slug: d.slug || slugify(d.name) || `product-${Date.now().toString(36)}`,
    description: d.description,
    category_id: d.categoryId,
    images: d.images,
    published: formData.get("published") === "on",
  };

  const db = await serverDb();
  let productId = id;
  try {
    let oldImages: string[] = [];
    if (productId) {
      const { data } = await db.from("products").select("images").eq("id", productId).single().throwOnError();
      oldImages = data.images;
      await db.from("products").update(values).eq("id", productId).throwOnError();
    } else {
      // Saved as a draft until its options are in, so a half-saved product is never on sale.
      const { data } = await db
        .from("products")
        .insert({ ...values, published: false })
        .select("id")
        .single()
        .throwOnError();
      productId = data.id as string;
    }

    // Remove options that were deleted in the form, then update the rest and add the new ones.
    const keep = d.variants.flatMap((v) => (v.id ? [v.id] : []));
    let removal = db.from("product_variants").delete().eq("product_id", productId!);
    if (keep.length) removal = removal.not("id", "in", `(${keep.join(",")})`);
    await removal.throwOnError();

    for (const [position, v] of d.variants.entries()) {
      const row = {
        product_id: productId,
        color: v.color || null,
        color_code: (v.color && v.colorCode) || null,
        image: v.color && d.images.includes(v.image) ? v.image : null, // only a photo this product still has
        size: v.size || null, // the database builds the label from these two
        sku: v.sku || null,
        price_cents: Math.round(Number(v.price) * 100),
        stock: Number(v.stock),
        position,
      };
      if (v.id) await db.from("product_variants").update(row).eq("id", v.id).throwOnError();
      else await db.from("product_variants").insert(row).throwOnError();
    }

    if (!id) await db.from("products").update({ published: values.published }).eq("id", productId!).throwOnError();

    for (const url of oldImages.filter((u) => !d.images.includes(u))) await deleteImage(url);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      return { ok: false, message: "That slug, SKU, or color and size combination is already in use." };
    }
    console.error("saveProduct failed", err);
    return { ok: false, message: "Could not save. Open the product again and check it." };
  }

  refresh();
  redirect("/admin/products");
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;

  const db = await serverDb();
  const { data } = await db.from("products").delete().eq("id", id).select("images").maybeSingle().throwOnError();
  for (const url of data?.images ?? []) await deleteImage(url);
  refresh();
}
