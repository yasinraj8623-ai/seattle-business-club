export const ORDER_STATUSES = ["pending", "paid", "fulfilled", "partially_refunded", "refunded", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  path: string;
  depth: number;
};

export type VariantRow = {
  id: string;
  name: string; // "Blue / M", or "" for a single variant
  color: string | null;
  colorCode: string | null; // "#RRGGBB" for the swatch
  size: string | null;
  image: string | null; // photo for this color
  sku: string | null;
  priceCents: number;
  stock: number;
  position: number;
};

export type ProductRow = {
  id: string;
  categoryId: string | null;
  name: string;
  slug: string;
  description: string;
  images: string[];
  published: boolean;
  variants: VariantRow[];
};

export type OrderRow = {
  id: string;
  orderNumber: number;
  email: string | null; // a guest's arrives with payment
  userId: string | null; // null for guests
  accessToken: string;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingName: string | null;
  shippingAddress: Record<string, string | null> | null;
  createdAt: string;
  refundedCents: number;
  fulfilledAt: string | null;
  restocked: boolean;
  cancelRequestedAt: string | null;
  cancelReason: string | null;
  items: { id: string; productName: string; variantName: string; sku: string | null; unitPriceCents: number; quantity: number }[];
};

export const CATEGORY_COLUMNS = "id, name, slug, parentId:parent_id, path, depth";

export const PRODUCT_COLUMNS =
  "id, categoryId:category_id, name, slug, description, images, published, variants:product_variants(id, name, color, colorCode:color_code, size, image, sku, priceCents:price_cents, stock, position)";

export const ORDER_COLUMNS =
  "id, orderNumber:order_number, email, userId:user_id, accessToken:access_token, status, subtotalCents:subtotal_cents, shippingCents:shipping_cents, taxCents:tax_cents, totalCents:total_cents, shippingName:shipping_name, shippingAddress:shipping_address, createdAt:created_at, refundedCents:refunded_cents, fulfilledAt:fulfilled_at, restocked, cancelRequestedAt:cancel_requested_at, cancelReason:cancel_reason, items:order_items(id, productName:product_name, variantName:variant_name, sku, unitPriceCents:unit_price_cents, quantity)";

/** Words for customers and the admin tabs. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  fulfilled: "Shipped",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

export const formatMoney = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

/** "Hoodie (Blue / M)", or just "Hoodie" for a single variant. */
export const itemLabel = (product: string, variant: string) => (variant ? `${product} (${variant})` : product);

export const orderCode = (n: number) => `#${String(n).padStart(5, "0")}`;

export const sortVariants = (variants: VariantRow[]) => [...variants].sort((a, b) => a.position - b.position);

/** Tree order (parents before their children, siblings by name). */
export function sortCategories(list: CategoryRow[]) {
  const children = (parentId: string | null): CategoryRow[] =>
    list
      .filter((c) => c.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .flatMap((c) => [c, ...children(c.id)]);
  return children(null);
}
