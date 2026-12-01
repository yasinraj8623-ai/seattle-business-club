import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { seattleToday } from "@/lib/events";
import type { MemberRow } from "@/lib/members";
import { serverDb } from "@/lib/supabase/server";
import { APPLICATION_COLUMNS, type ApplicationRow } from "@/lib/types";
import MemberForm from "../_components/MemberForm";
import { createMember } from "../actions";

export default async function NewMemberPage({ searchParams }: { searchParams: Promise<{ application?: string }> }) {
  await requireAdmin();
  const { application } = await searchParams;

  // Coming from an approved application: start with what the applicant already told us.
  let prefill: Partial<MemberRow> = { joinedOn: seattleToday() };
  if (z.uuid().safeParse(application).success) {
    const db = await serverDb();
    const { data } = await db
      .from("applications")
      .select(APPLICATION_COLUMNS)
      .eq("id", application!)
      .maybeSingle()
      .throwOnError();
    const a = data as unknown as ApplicationRow | null;
    if (a) {
      prefill = {
        ...prefill,
        applicationId: a.id,
        fullName: `${a.firstName} ${a.lastName}`,
        email: a.email,
        phone: a.phone,
        city: a.city,
        jobTitle: a.profession,
        linkedin: a.linkedin,
        instagram: a.instagram,
        website: a.website,
        bio: a.passion,
        lookingFor: a.introduction,
      };
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Add member</h1>
      <MemberForm action={createMember} member={prefill} submitLabel="Add member" />
    </div>
  );
}
