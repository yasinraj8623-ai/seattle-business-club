import "server-only";
import { Resend } from "resend";
import { renderEmail, type EmailContent } from "@/lib/email-template";
import { siteUrl } from "@/lib/stripe";

export const emailFrom = () => process.env.EMAIL_FROM || "Seattle Business Club <onboarding@resend.dev>";

/** The styled version of an email. The plain `text` is still sent along for clients that don't show HTML. */
export const emailHtml = (content: EmailContent) => renderEmail(content, siteUrl());

/** Returns an error message, or null when Resend accepted the email. Never throws. */
export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  /** Styled layout. Without it the heading is the subject and the body is the plain text. */
  content?: EmailContent;
}) {
  if (!process.env.RESEND_API_KEY) return "Email isn't set up (RESEND_API_KEY is missing).";
  const { content, ...rest } = message;
  const html = emailHtml(content ?? { heading: message.subject, body: message.text });
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: emailFrom(), ...rest, html });
    if (error) {
      console.error("email failed", error);
      return error.message;
    }
    return null;
  } catch (err) {
    console.error("email failed", err);
    return "The email service could not be reached.";
  }
}
