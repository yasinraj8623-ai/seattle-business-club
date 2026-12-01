import "server-only";
import Stripe from "stripe";

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing environment variable STRIPE_SECRET_KEY (see .env.example)");
  return new Stripe(key);
}

/** Flat shipping rate in cents. 0 until SHIPPING_CENTS is set. */
export const shippingCents = () => Math.max(0, Math.trunc(Number(process.env.SHIPPING_CENTS) || 0));

/** Public address of this site, used for links back from Stripe and from emails. */
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
