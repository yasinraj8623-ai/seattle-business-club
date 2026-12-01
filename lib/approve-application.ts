import "server-only";
import { inviteMember } from "@/lib/member-account";
import { seattleToday } from "@/lib/events";
import { serverDb } from "@/lib/supabase/server";
import { APPLICATION_COLUMNS, type ApplicationRow } from "@/lib/types";

// Callers must have checked requireAdmin(). Both return a message for the admin, or null.

export async function memberFromApplication(applicationId: string) {
  try {
    const db = await serverDb();
    const { data } = await db
      .from("applications")
      .select(APPLICATION_COLUMNS)
      .eq("id", applicationId)
      .single()
      .throwOnError();
    const a = data as unknown as ApplicationRow;

    const existing = await db
      .from("members")
      .select("id, user_id")
      .or(`application_id.eq.${a.id},email.eq."${a.email.replace(/[\\"]/g, "\\$&")}"`)
      .limit(1)
      .throwOnError();
    let member = existing.data?.[0] as { id: string; user_id: string | null } | undefined;

    if (member) {
      await db.from("members").update({ status: "active" }).eq("id", member.id).throwOnError();
      if (member.user_id) return null; // already has a login; don't email again
    } else {
      const inserted = await db
        .from("members")
        .insert({
          application_id: a.id,
          full_name: `${a.firstName} ${a.lastName}`,
          email: a.email,
          phone: a.phone,
          city: a.city,
          job_title: a.profession,
          linkedin: a.linkedin,
          instagram: a.instagram,
          website: a.website,
          bio: a.passion,
          looking_for: a.introduction,
          joined_on: seattleToday(),
        })
        .select("id, user_id")
        .single()
        .throwOnError();
      member = inserted.data as { id: string; user_id: string | null };
    }

    const problem = await inviteMember(member.id);
    return problem ? `Approved and added as a member, but the email was not sent: ${problem}` : null;
  } catch (err) {
    console.error("memberFromApplication failed", applicationId, err);
    return "Approved, but the member could not be created. Try again from Members.";
  }
}

/** An application that is no longer approved loses member access. */
export async function pauseMemberOfApplication(applicationId: string) {
  try {
    const db = await serverDb();
    await db.from("members").update({ status: "paused" }).eq("application_id", applicationId).throwOnError();
    return null;
  } catch (err) {
    console.error("pauseMemberOfApplication failed", applicationId, err);
    return "Status saved, but the member could not be paused. Check Members.";
  }
}
