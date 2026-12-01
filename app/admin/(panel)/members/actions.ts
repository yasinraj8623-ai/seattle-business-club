"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { inviteMember } from "@/lib/member-account";
import { memberSchema } from "@/lib/members";
import { deleteImage } from "@/lib/storage";
import { secretDb } from "@/lib/supabase/admin";
import { serverDb } from "@/lib/supabase/server";

export type MemberState = { ok: boolean; errors?: Record<string, string>; message?: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

function parse(formData: FormData) {
  const parsed = memberSchema.safeParse(Object.fromEntries(formData));
  if (parsed.success) return { data: parsed.data, errors: null };

  const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
  const errors = Object.fromEntries(Object.entries(fieldErrors).map(([k, v]) => [k, v[0]]));
  return { data: null, errors };
}

function toValues(d: NonNullable<ReturnType<typeof parse>["data"]>) {
  const { applicationId, fullName, jobTitle, lookingFor, joinedOn, renewsOn, ...rest } = d;
  return {
    ...rest,
    application_id: applicationId,
    full_name: fullName,
    job_title: jobTitle,
    looking_for: lookingFor,
    joined_on: joinedOn,
    renews_on: renewsOn,
  };
}

function failure(err: unknown, fallback: string): MemberState {
  const e = err as { code?: string; message?: string };
  if (e?.code === "23505") {
    return e.message?.includes("application_id")
      ? { ok: false, message: "This applicant is already a member." }
      : { ok: false, errors: { email: "A member with this email already exists" } };
  }
  console.error(fallback, err);
  return { ok: false, message: fallback };
}

export async function createMember(_prev: MemberState, formData: FormData): Promise<MemberState> {
  await requireAdmin();
  const { data, errors } = parse(formData);
  if (!data) return { ok: false, errors };

  let id: string;
  try {
    const db = await serverDb();
    const { data: row } = await db.from("members").insert(toValues(data)).select("id").single().throwOnError();
    id = row.id;
  } catch (err) {
    return failure(err, "Could not add member. Try again.");
  }

  const problem = data.status === "active" ? await inviteMember(id) : null;
  revalidatePath("/admin/members");
  // The member exists either way; the edit page has a button to send the invitation again.
  redirect(problem ? `/admin/members/${id}?invite=failed` : "/admin/members");
}

export async function resendInvite(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return;
  const problem = await inviteMember(id);
  redirect(`/admin/members/${id}?invite=${problem ? "failed" : "sent"}`);
}

export async function updateMember(id: string, _prev: MemberState, formData: FormData): Promise<MemberState> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "Invalid member." };

  const { data, errors } = parse(formData);
  if (!data) return { ok: false, errors };

  try {
    const db = await serverDb();
    const { data: existing } = await db
      .from("members")
      .select("photo, email, user_id")
      .eq("id", id)
      .maybeSingle()
      .throwOnError();
    await db.from("members").update(toValues(data)).eq("id", id).throwOnError();
    // They sign in with this address, so keep the login account in step.
    if (existing?.user_id && existing.email !== data.email) {
      const { error } = await secretDb().auth.admin.updateUserById(existing.user_id, {
        email: data.email,
        email_confirm: true,
      });
      if (error) {
        await db.from("members").update({ email: existing.email }).eq("id", id).throwOnError();
        return { ok: false, errors: { email: "Another login account already uses this email" } };
      }
    }
    if (existing?.photo && existing.photo !== data.photo) await deleteImage(existing.photo);
  } catch (err) {
    return failure(err, "Could not save changes. Try again.");
  }

  revalidatePath("/admin/members");
  redirect("/admin/members");
}

export async function deleteMember(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid member." };

  try {
    const db = await serverDb();
    const { data: row } = await db.from("members").delete().eq("id", id).select("photo").maybeSingle().throwOnError();
    await deleteImage(row?.photo);
  } catch (err) {
    console.error("deleteMember failed", err);
    return { ok: false, error: "Could not delete member." };
  }

  revalidatePath("/admin/members");
  return { ok: true };
}
