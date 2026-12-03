import "server-only";
import { z } from "zod";
import { ORDER_COLUMNS, type OrderRow } from "@/lib/shop";
import { secretDb } from "@/lib/supabase/admin";

/**
 * The order behind a private link (/orders/<token>). The token is a random UUID that only the buyer
 * receives, on the thank-you page and in their emails. Unpaid checkouts are not shown.
 */
export async function orderByToken(token: string) {
  if (!z.uuid().safeParse(token).success) return null;
  const { data } = await secretDb()
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("access_token", token)
    .neq("status", "pending")
    .maybeSingle()
    .throwOnError();
  return data as unknown as OrderRow | null;
}
