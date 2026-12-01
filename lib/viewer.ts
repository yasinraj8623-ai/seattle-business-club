import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { MEMBER_COLUMNS, type MemberRow } from "@/lib/members";
import { secretDb } from "@/lib/supabase/admin";
import { serverDb } from "@/lib/supabase/server";

/** Who is signed in: the auth user, their member record (if any) and whether they are an admin. */
export const getViewer = cache(async () => {
  const {
    data: { user },
  } = await (await serverDb()).auth.getUser();
  if (!user?.email) return null;

  // Secret key, limited to the signed-in user's own row (members are otherwise admin-only).
  const { data } = await secretDb()
    .from("members")
    .select(MEMBER_COLUMNS)
    .eq("user_id", user.id)
    .maybeSingle()
    .throwOnError();
  const member = data as unknown as MemberRow | null;
  const admin = await isAdmin();

  return { id: user.id, email: user.email, member, admin, allowed: admin || member?.status === "active" };
});

export async function requireViewer(next = "/account") {
  const viewer = await getViewer();
  if (!viewer?.allowed) redirect(`/account/login?redirect=${encodeURIComponent(next)}`);
  return viewer;
}
