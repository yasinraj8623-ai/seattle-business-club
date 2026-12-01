"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";

const schema = z.object({ token_hash: z.string().min(10).max(200), type: z.enum(["invite", "recovery"]) });

export async function confirmLink(formData: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/auth/confirm?expired=1");

  const { error } = await (await serverDb()).auth.verifyOtp(parsed.data);
  if (error) redirect("/auth/confirm?expired=1");
  redirect("/account/set-password");
}
