"use server";

import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { contactSchema } from "@/lib/contact-validation";

export type ContactState = { ok: boolean; errors?: string[] };

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: bots fill this hidden field, people don't.
  // The field name must not look like anything browser autofill would fill in.
  if (formData.get("hp_extra")) {
    console.warn("form ignored: hidden anti-bot field was filled");
    return {
      ok: false,
      errors: ["Not sent: a hidden field was filled automatically. Turn off form-filling extensions and try again."],
    };
  }

  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
    return {
      ok: false,
      errors: Object.entries(fieldErrors).map(([field, msgs]) => `${field}: ${msgs[0]}`),
    };
  }

  const { name, email, subject, message } = parsed.data;

  if (!process.env.NOTIFY_EMAIL) {
    console.error("sendContactMessage: NOTIFY_EMAIL is missing");
    return { ok: false, errors: ["Something went wrong. Please try again in a moment."] };
  }

  const failure = await sendEmail({
    to: process.env.NOTIFY_EMAIL,
    replyTo: email,
    subject: `Contact: ${subject}`,
    content: { heading: subject, body: `From ${name} <${email}>\n\n${message}`, note: "Reply to this email to answer them directly." },
    text: `From: ${name} <${email}>\n\n${message}`,
  });
  if (failure) {
    console.error("sendContactMessage failed:", failure);
    return { ok: false, errors: ["Could not send your message. Please try again in a moment."] };
  }

  return { ok: true };
}
