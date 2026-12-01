"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { serverDb } from "@/lib/supabase/server";

export async function markFulfilled(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;

  const db = await serverDb();
  // Only a paid order can be shipped.
  await db.from("orders").update({ status: "fulfilled" }).eq("id", id).eq("status", "paid").throwOnError();
  revalidatePath("/admin/orders");
}
