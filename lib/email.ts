import "server-only";
import { Resend } from "resend";

export const emailFrom = () => process.env.EMAIL_FROM || "Seattle Business Club <onboarding@resend.dev>";

/** Returns an error message, or null when Resend accepted the email. Never throws. */
export async function sendEmail(message: { to: string; subject: string; text: string }) {
  if (!process.env.RESEND_API_KEY) return "Email isn't set up (RESEND_API_KEY is missing).";
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: emailFrom(), ...message });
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
