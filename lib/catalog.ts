import type { CategoryRow, ProductRow, VariantRow } from "@/lib/shop";

// ---------- categories and their addresses ----------

/** Root-to-leaf chain of a category, e.g. [Apparel, Hoodies]. */
export function categoryChain(categories: CategoryRow[], id: string | null) {
  const chain: CategoryRow[] = [];
  let current = categories.find((c) => c.id === id);
  while (current && chain.length < 20) {
    chain.unshift(current);
    current = categories.find((c) => c.id === current!.parentId);
  }
  return chain;
}

/** "/collections/apparel/hoodies" */
export const categoryHref = (categories: CategoryRow[], id: string) =>
  `/collections/${categoryChain(categories, id)
    .map((c) => c.slug)
    .join("/")}`;

/** Follows the slugs down the tree. A slug is only unique among its siblings, so the whole path matters. */
export function findCategory(categories: CategoryRow[], slugs: string[]) {
  let parentId: string | null = null;
  let found: CategoryRow | undefined;
  for (const slug of slugs) {
    found = categories.find((c) => c.parentId === parentId && c.slug === slug);
    if (!found) return undefined;
    parentId = found.id;
  }
  return found;
}

// ---------- filters and sorting ----------

export const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];

export type Filters = {
  colors: string[];
  sizes: string[];
  min: number | null; // dollars
  max: number | null;
  inStock: boolean;
  sort: Sort;
};

export type SearchParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: SearchParams): Filters {
  const text = (key: string) => {
    const v = params[key];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  const list = (key: string) => text(key).split(",").filter(Boolean).slice(0, 30);
  const money = (key: string) => {
    const n = Number(text(key));
    return text(key) !== "" && Number.isFinite(n) && n >= 0 ? n : null;
  };

  return {
    colors: list("color"),
    sizes: list("size"),
    min: money("min"),
    max: money("max"),
    inStock: text("stock") === "1",
    sort: SORTS.find((s) => s.value === text("sort"))?.value ?? "newest",
  };
}

const matches = (v: VariantRow, f: Filters) =>
  (!f.colors.length || (!!v.color && f.colors.includes(v.color))) &&
  (!f.sizes.length || (!!v.size && f.sizes.includes(v.size))) &&
  (f.min === null || v.priceCents >= f.min * 100) &&
  (f.max === null || v.priceCents <= f.max * 100) &&
  (!f.inStock || v.stock > 0);

export const lowestPrice = (p: ProductRow) => (p.variants.length ? Math.min(...p.variants.map((v) => v.priceCents)) : 0);

/** A product is kept when one single variant satisfies every filter. The input is already newest first. */
export function applyFilters(products: ProductRow[], f: Filters) {
  const kept = products.filter((p) => p.variants.some((v) => matches(v, f)));
  if (f.sort === "price-asc") return kept.sort((a, b) => lowestPrice(a) - lowestPrice(b));
  if (f.sort === "price-desc") return kept.sort((a, b) => lowestPrice(b) - lowestPrice(a));
  if (f.sort === "name") return kept.sort((a, b) => a.name.localeCompare(b.name));
  return kept;
}

const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "2xl", "xxxl", "3xl"];

/** The colors and sizes that exist in these products, for the filter panel. */
export function filterOptions(products: ProductRow[]) {
  const colors = new Map<string, string | null>();
  const sizes = new Set<string>();
  for (const v of products.flatMap((p) => p.variants)) {
    if (v.color) colors.set(v.color, colors.get(v.color) ?? v.colorCode);
    if (v.size) sizes.add(v.size);
  }
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s.toLowerCase());
    return i === -1 ? SIZE_ORDER.length : i;
  };
  return {
    colors: [...colors]
      .map(([name, code]) => ({ name, code, count: products.filter((p) => p.variants.some((v) => v.color === name)).length }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    sizes: [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true })),
  };
}
