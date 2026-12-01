"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/types";
import { isAdmin, requireAdmin } from "@/lib/admin-auth";
import { safeNext } from "@/lib/safe-next";
import { memberFromApplication, pauseMemberOfApplication } from "@/lib/approve-application";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function login(formData: FormData) {
  const target = safeNext(formData.get("redirect"), "/admin/dashboard");
  const failed = `/admin/login?error=1&redirect=${encodeURIComponent(target)}`;
  const db = await serverDb();
  const { error } = await db.auth.signInWithPassword({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  if (error) redirect(failed);

  if (!(await isAdmin())) {
    await db.auth.signOut();
    redirect(failed);
  }
  redirect(target);
}

export async function logout() {
  const db = await serverDb();
  await db.auth.signOut();
  redirect("/admin/login");
}

export async function setStatus(id: string, status: ApplicationStatus): Promise<ActionResult> {
  await requireAdmin(); // actions are public endpoints, so check every time

  const parsed = z.object({ id: z.uuid(), status: z.enum(APPLICATION_STATUSES) }).safeParse({ id, status });
  if (!parsed.success) return { ok: false, error: "Invalid request." };

  try {
    const db = await serverDb();
    await db
      .from("applications")
      .update({
        status: parsed.data.status,
        reviewed_at: parsed.data.status === "pending" ? null : new Date().toISOString(),
      })
      .eq("id", parsed.data.id)
      .throwOnError();
  } catch (err) {
    console.error("setStatus failed", err);
    return { ok: false, error: "Could not update status. Try again." };
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/members");

  const problem =
    parsed.data.status === "approved"
      ? await memberFromApplication(parsed.data.id)
      : await pauseMemberOfApplication(parsed.data.id);
  return problem ? { ok: false, error: problem } : { ok: true };
}

export async function deleteApplication(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid request." };

  try {
    const db = await serverDb();
    // The status filter is the rule: an approved application is a member's record and stays.
    const { data } = await db
      .from("applications")
      .delete()
      .eq("id", id)
      .in("status", ["pending", "rejected"])
      .select("id")
      .throwOnError();
    if (!data?.length) return { ok: false, error: "Only pending or rejected applications can be deleted." };
  } catch (err) {
    console.error("deleteApplication failed", err);
    return { ok: false, error: "Could not delete the application. Try again." };
  }

  revalidatePath("/admin/applications");
  revalidatePath("/admin/dashboard");
  return { ok: true };
}

export async function saveNotes(id: string, notes: string): Promise<ActionResult> {
  await requireAdmin();

  const parsed = z.object({ id: z.uuid(), notes: z.string().max(4000) }).safeParse({ id, notes });
  if (!parsed.success) return { ok: false, error: "Notes are too long (max 4000 characters)." };

  try {
    const db = await serverDb();
    await db
      .from("applications")
      .update({ notes: parsed.data.notes.trim() || null })
      .eq("id", parsed.data.id)
      .throwOnError();
  } catch (err) {
    console.error("saveNotes failed", err);
    return { ok: false, error: "Could not save notes. Try again." };
  }

  revalidatePath("/admin/applications");
  return { ok: true };
}
