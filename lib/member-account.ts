import "server-only";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/stripe";
import { secretDb } from "@/lib/supabase/admin";

// Callers must check permission first: everything here uses the secret key.

type Member = { id: string; email: string; full_name: string; user_id: string | null };

// Creates the login account if there isn't one, and returns a one-time link to choose a password.
async function passwordLink(member: Member) {
  const db = secretDb();
  let result = await db.auth.admin.generateLink({
    type: "invite",
    email: member.email,
    options: { data: { full_name: member.full_name } },
  });
  if (result.error?.code === "email_exists") {
    result = await db.auth.admin.generateLink({ type: "recovery", email: member.email });
  }
  if (result.error) throw result.error;

  const { user, properties } = result.data;
  if (member.user_id !== user.id) {
    await db.from("members").update({ user_id: user.id }).eq("id", member.id).throwOnError();
  }
  // Our own page, with a button: mail scanners that open links can't use up the one-time token.
  return `${siteUrl()}/auth/confirm?token_hash=${properties.hashed_token}&type=${properties.verification_type}`;
}

/** Welcome email with the set-password link. Returns an error message, or null on success. */
export async function inviteMember(memberId: string) {
  try {
    const { data } = await secretDb()
      .from("members")
      .select("id, email, full_name, user_id")
      .eq("id", memberId)
      .single()
      .throwOnError();
    const member = data as Member;
    const link = await passwordLink(member);

    return await sendEmail({
      to: member.email,
      subject: "Welcome to the Seattle Business Club",
      content: {
        heading: "Welcome to the club",
        body: `Hi ${member.full_name},\n\nYou are now a member of the Seattle Business Club. Choose your password to open your member account.`,
        button: { label: "Choose your password", url: link },
        note: `The link works once and expires soon. If it has expired, use "Forgot password" on the login page:\n${siteUrl()}/account/login`,
      },
      text: `Hi ${member.full_name},\n\nYou are now a member of the Seattle Business Club.\n\nChoose your password to open your member account:\n${link}\n\nThe link works once and expires soon. If it has expired, use "Forgot password" here:\n${siteUrl()}/account/login`,
    });
  } catch (err) {
    console.error("inviteMember failed", memberId, err);
    return "Could not create the login account.";
  }
}

/** "Forgot password". Does nothing for unknown emails, and the caller gives the same answer either way. */
export async function sendPasswordReset(email: string) {
  const db = secretDb();
  const { data } = await db
    .from("members")
    .select("id, email, full_name, user_id")
    .eq("email", email)
    .eq("status", "active")
    .maybeSingle()
    .throwOnError();
  const member = data as Member | null;
  if (!member) return;

  // At most one email every two minutes, so the form can't be used to flood someone.
  if (member.user_id) {
    const { data: found } = await db.auth.admin.getUserById(member.user_id);
    const sentAt = found.user?.recovery_sent_at;
    if (sentAt && Date.now() - new Date(sentAt).getTime() < 120_000) return;
  }

  const link = await passwordLink(member);
  await sendEmail({
    to: member.email,
    subject: "Choose a new password",
    content: {
      heading: "Choose a new password",
      body: `Hi ${member.full_name},\n\nUse the button below to choose a new password.`,
      button: { label: "Choose a new password", url: link },
      note: "If you didn't ask for this, you can ignore this email.",
    },
    text: `Hi ${member.full_name},\n\nUse this link to choose a new password:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
  });
}
