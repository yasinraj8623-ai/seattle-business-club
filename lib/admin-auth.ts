import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverDb } from "@/lib/supabase/server";

export const isAdmin = cache(async () => {
  const db = await serverDb();
  const {
    data: { user },
  } = await db.auth.getUser(); // verified with Supabase, not just read from the cookie
  if (!user) return false;

  const { data } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "admin";
});

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
