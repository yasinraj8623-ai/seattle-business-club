"use server";

import { createHash, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { redirect } from "next/navigation";
import { publicDb } from "@/lib/supabase/public";
import { secretDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/viewer";
import { releasePendingOrders } from "@/lib/pending-orders";
import { itemLabel } from "@/lib/shop";
import { shippingCents, siteUrl, stripe } from "@/lib/stripe";

export type CartItem = {
  variantId: string;
  productName: string;
  color: string | null;
  colorCode: string | null;
  size: string | null;
  sku: string | null;
  slug: string;
  image: string;
  priceCents: number;
  stock: number;
};

const idsSchema = z.array(z.uuid()).max(50);

// Current names and prices for what's in the cart. Unpublished or deleted items are simply not returned.
export async function getCartItems(variantIds: string[]): Promise<CartItem[]> {
  const ids = idsSchema.safeParse(variantIds);
  if (!ids.success || !ids.data.length) return [];

  const { data } = await publicDb()
    .from("product_variants")
    .select("id, color, color_code, size, image, sku, price_cents, stock, product:products!inner(name, slug, images, published)")
    .in("id", ids.data)
    .eq("product.published", true)
    .throwOnError();

  type Row = {
    id: string;
    color: string | null;
    color_code: string | null;
    size: string | null;
    image: string | null;
    sku: string | null;
    price_cents: number;
    stock: number;
    product: { name: string; slug: string; images: string[] };
  };
  return ((data ?? []) as unknown as Row[]).map((v) => ({
    variantId: v.id,
    productName: v.product.name,
    color: v.color,
    colorCode: v.color_code,
    size: v.size,
    sku: v.sku,
    slug: v.product.slug,
    image: v.image ?? v.product.images[0],
    priceCents: v.price_cents,
    stock: v.stock,
  }));
}

const CHECKOUT_COOKIE = "sbc_checkout";
const MAX_OPEN_CHECKOUTS = 5;

const linesSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(20) }))
  .min(1)
  .max(50);

export async function checkout(lines: { variantId: string; quantity: number }[]): Promise<{ error: string }> {
  const parsed = linesSchema.safeParse(lines);
  if (!parsed.success) return { error: "Your cart is empty or invalid." };

  if (!process.env.STRIPE_SECRET_KEY) return { error: "Online payment isn't set up yet." };

  // Members buy as themselves; anyone else checks out as a guest.
  const viewer = await getViewer();
  const member = viewer?.allowed ? viewer : null;

  // A guest's browser, so their own earlier unpaid checkout can be replaced.
  const store = await cookies();
  let checkoutKey = store.get(CHECKOUT_COOKIE)?.value;
  if (!checkoutKey || !/^[\w-]{20,64}$/.test(checkoutKey)) {
    checkoutKey = randomUUID();
    store.set(CHECKOUT_COOKIE, checkoutKey, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/" });
  }

  // An earlier unpaid checkout would otherwise keep holding the same stock.
  await releasePendingOrders(member ? { userId: member.id } : { checkoutKey });

  const db = secretDb();

  // Unpaid checkouts hold stock for about 30 minutes; one visitor may hold only a few at once.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const clientIpHash = createHash("sha256").update(`sbc-checkout:${ip}`).digest("hex");
  const { count: holding } = await db
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .eq("client_ip_hash", clientIpHash)
    .gte("created_at", new Date(Date.now() - 35 * 60 * 1000).toISOString())
    .throwOnError();
  if ((holding ?? 0) >= MAX_OPEN_CHECKOUTS) {
    return { error: "Too many checkouts are open from your connection. Finish or close one, or try again in 30 minutes." };
  }

  const { data: orderId, error } = await db.rpc("create_order", {
    p_user: member?.id ?? null,
    p_email: member?.email ?? null, // a guest's email comes from Stripe
    p_items: parsed.data,
    p_shipping: shippingCents(),
  });
  if (error) {
    if (error.message.includes("OUT_OF_STOCK")) {
      return { error: "Something in your cart is no longer available in that quantity." };
    }
    console.error("create_order failed", error);
    return { error: "Could not start checkout. Try again." };
  }

  let url: string;
  try {
    await db.from("orders").update({ checkout_key: checkoutKey, client_ip_hash: clientIpHash }).eq("id", orderId).throwOnError();

    const { data: items } = await db
      .from("order_items")
      .select("product_name, variant_name, unit_price_cents, quantity")
      .eq("order_id", orderId)
      .throwOnError();

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      ...(member && { customer_email: member.email }), // Stripe asks guests for theirs
      client_reference_id: orderId,
      metadata: { orderId },
      line_items: items!.map((i) => ({
        quantity: i.quantity,
        price_data: {
          currency: "usd",
          unit_amount: i.unit_price_cents,
          product_data: { name: itemLabel(i.product_name, i.variant_name) },
        },
      })),
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: "Standard shipping",
            type: "fixed_amount",
            fixed_amount: { amount: shippingCents(), currency: "usd" },
          },
        },
      ],
      automatic_tax: { enabled: process.env.STRIPE_TAX === "true" },
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60, // reserved stock is released after this
      success_url: `${siteUrl()}/cart/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/cart`,
    });
    await db.from("orders").update({ stripe_session_id: session.id }).eq("id", orderId).throwOnError();
    url = session.url!;
  } catch (err) {
    console.error("checkout session failed", err);
    await db.rpc("cancel_order", { p_order: orderId });
    return { error: "Could not start payment. Try again." };
  }

  redirect(url);
}
