// Creates sample categories and DRAFT products from the client's images. Prices and stock are placeholders.
//
//   node --env-file=.env scripts/seed-sample-products.mjs
//
// Safe to run again: anything that already exists (same slug) is left alone.
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const images = new URL("../../seattle-business-club's files/products/", import.meta.url);

async function category(name, slug, parentId = null) {
  let query = db.from("categories").select("id").eq("slug", slug);
  query = parentId ? query.eq("parent_id", parentId) : query.is("parent_id", null);
  const { data: found } = await query.maybeSingle().throwOnError();
  if (found) return found.id;
  const { data } = await db
    .from("categories")
    .insert({ name, slug, parent_id: parentId })
    .select("id")
    .single()
    .throwOnError();
  return data.id;
}

async function upload(file) {
  const path = `products/sample/${file}.jpg`;
  const bucket = db.storage.from("media");
  const { error } = await bucket.upload(path, await readFile(new URL(`${file}.jpg`, images)), {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

const apparel = await category("Apparel", "apparel");
const hoodies = await category("Hoodies", "hoodies", apparel);
const headwear = await category("Headwear", "headwear", apparel);
const bags = await category("Bags", "bags");

const sizes = ["S", "M", "L", "XL", "XXL"];
const products = [
  ["Club Hoodie", "club-hoodie", hoodies, ["hoodie-blue-front", "hoodie-blue-back"], sizes, 5000],
  ["Club Beanie", "club-beanie", headwear, ["beanie-blue"], ["One size"], 2500],
  ["Club Cap", "club-cap", headwear, ["cap-cream-blue"], ["One size"], 2500],
  ["Wordmark Tote", "wordmark-tote", bags, ["tote-wordmark"], ["One size"], 2000],
  ["Logo Tote", "logo-tote", bags, ["tote-logo"], ["One size"], 2000],
];

for (const [name, slug, categoryId, files, options, price] of products) {
  const { data: found } = await db.from("products").select("id").eq("slug", slug).maybeSingle().throwOnError();
  if (found) {
    console.log(`${name}: already exists, skipped`);
    continue;
  }
  const urls = [];
  for (const file of files) urls.push(await upload(file));

  const { data } = await db
    .from("products")
    .insert({ name, slug, category_id: categoryId, images: urls, published: false, description: "SAMPLE: replace this text." })
    .select("id")
    .single()
    .throwOnError();
  await db
    .from("product_variants")
    .insert(
      options.map((option, position) => ({
        product_id: data.id,
        size: option === "One size" ? null : option,
        price_cents: price,
        stock: 10,
        position,
      })),
    )
    .throwOnError();
  console.log(`${name}: created as draft`);
}
console.log("\nDone. Set real prices and stock in Admin > Products before publishing.");
