"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sendPasswordReset } from "@/lib/member-account";
import { safeNext } from "@/lib/safe-next";
import { secretDb } from "@/lib/supabase/admin";
import { serverDb } from "@/lib/supabase/server";
import { getViewer, requireViewer } from "@/lib/viewer";

export type AuthState = { message?: string; ok?: boolean };

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));
const password = z.string().min(8, "Password needs at least 8 characters").max(72);

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = z.object({ email, password }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  const db = await serverDb();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return { message: "Wrong email or password." };

  const viewer = await getViewer();
  if (!viewer?.allowed) {
    await db.auth.signOut();
    return { message: "This account doesn't have an active membership. Contact the club." };
  }
  const next = safeNext(formData.get("redirect"));
  redirect(viewer.admin && next === "/account" ? "/admin/dashboard" : next);
}

export async function forgotPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  try {
    await sendPasswordReset(parsed.data);
  } catch (err) {
    console.error("forgotPassword failed", err);
  }
  // Same answer for everyone, so the form doesn't reveal who is a member.
  return { ok: true, message: "If that email belongs to a member, a link is on its way." };
}

export async function setPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  await requireViewer("/account/set-password");
  const parsed = password.safeParse(formData.get("password"));
  if (!parsed.success) return { message: parsed.error.issues[0].message };
  if (formData.get("confirm") !== parsed.data) return { message: "The two passwords don't match." };

  const { error } = await (await serverDb()).auth.updateUser({ password: parsed.data });
  if (error) {
    return {
      message: error.code === "same_password" ? "Choose a password you haven't used." : "Could not save the password.",
    };
  }
  redirect("/account");
}

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

// Only these fields. Tier, status, email and notes stay in the club's hands.
const profileSchema = z.object({
  phone: optional(40),
  city: optional(80),
  bio: optional(2000),
  job_title: optional(120),
  company: optional(120),
  industry: optional(120),
  website: optional(300),
  linkedin: optional(300),
  instagram: optional(300),
  offering: optional(2000),
  looking_for: optional(2000),
});

export async function updateProfile(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const viewer = await requireViewer();
  if (!viewer.member) return { message: "There is no member profile for this account." };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Something is too long. Shorten it and try again." };

  const { error } = await secretDb().from("members").update(parsed.data).eq("id", viewer.member.id);
  if (error) {
    console.error("updateProfile failed", error);
    return { message: "Could not save. Try again." };
  }
  revalidatePath("/account");
  return { ok: true, message: "Saved." };
}

/** For the navbar. Returns only what it shows. */
export async function getNavAccount() {
  const viewer = await getViewer();
  if (!viewer?.allowed) return null;
  return {
    name: viewer.member?.fullName ?? "Admin",
    email: viewer.email,
    photo: viewer.member?.photo ?? null,
    admin: viewer.admin,
  };
}

export async function signOut() {
  await (await serverDb()).auth.signOut();
  redirect("/account/login");
}
