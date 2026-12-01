import { PRODUCT_COLUMNS, sortVariants, type ProductRow } from "@/lib/shop";
import type { InventoryRow } from "@/app/admin/(panel)/inventory/_components/InventoryTable";

export { PRODUCT_COLUMNS };

/** One row per variant, grouped by product name. */
export const inventoryRows = (products: ProductRow[]): InventoryRow[] =>
  [...products]
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((p) =>
      sortVariants(p.variants).map((v) => ({
        id: v.id,
        productId: p.id,
        product: p.name,
        published: p.published,
        image: v.image ?? p.images[0] ?? null,
        variant: v.name,
        colorCode: v.colorCode,
        sku: v.sku,
        stock: v.stock,
      })),
    );
