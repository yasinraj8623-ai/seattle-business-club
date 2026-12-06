"use server";

import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";
import { applicationSchema } from "@/lib/validation";

export type ApplyState = { ok: boolean; errors?: string[] };

export async function submitApplication(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  // Honeypot: bots fill this hidden field, people don't.
  // The field name must not look like anything browser autofill would fill in.
  if (formData.get("hp_extra")) {
    console.warn("form ignored: hidden anti-bot field was filled");
    return { ok: false, errors: ["Not sent: a hidden field was filled automatically. Turn off form-filling extensions and try again."] }; // never claim success for something we dropped
  }

  const parsed = applicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
    return {
      ok: false,
      errors: Object.entries(fieldErrors).map(([field, msgs]) => `${field}: ${msgs[0]}`),
    };
  }

  const data = parsed.data;

  try {
    const { error } = await secretDb()
      .from("applications")
      .insert({
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        phone: data.phone,
        age: data.age,
        city: data.city,
        profession: data.profession,
        linkedin: data.linkedin,
        instagram: data.instagram,
        website: data.website,
        source: data.source,
        passion: data.passion,
        one_message: data.oneMessage,
        why_join: data.whyJoin,
        introduction: data.introduction,
        referral_code: data.referralCode,
      });

    if (error?.code === "23505") {
      return { ok: false, errors: ["An application with this email already exists."] };
    }
    if (error) throw error;
  } catch (err) {
    console.error("submitApplication failed", err);
    return { ok: false, errors: ["Something went wrong. Please try again in a moment."] };
  }

  // sendEmail logs failures; the application is already saved either way.
  if (process.env.NOTIFY_EMAIL) {
    await sendEmail({
      to: process.env.NOTIFY_EMAIL,
      subject: `New application: ${data.firstName} ${data.lastName}`,
      content: {
        heading: "New membership application",
        body: `${data.firstName} ${data.lastName}\n${data.email}\n${data.linkedin}\n\n${data.whyJoin}`,
        button: { label: "Review applications", url: `${siteUrl()}/admin/applications` },
      },
      text: `${data.email}
${data.linkedin}

${data.whyJoin}`,
    });
  }

  return { ok: true };
}
