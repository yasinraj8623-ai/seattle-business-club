import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { MEMBER_COLUMNS, memberCode, type MemberRow } from "@/lib/members";
import { serverDb } from "@/lib/supabase/server";
import MemberForm from "../_components/MemberForm";
import { resendInvite, updateMember } from "../actions";

export default async function EditMemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ invite?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { invite } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();

  const db = await serverDb();
  const { data } = await db.from("members").select(MEMBER_COLUMNS).eq("id", id).maybeSingle().throwOnError();
  const member = data as unknown as MemberRow | null;
  if (!member) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        {member.fullName} <span className="text-base text-gray-500">{memberCode(member.memberNumber)}</span>
      </h1>
      {invite === "failed" && (
        <p role="alert" className="max-w-4xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          The invitation email could not be sent. Check the email settings, then send it again.
        </p>
      )}
      {invite === "sent" && <p className="text-sm text-green-700">Invitation sent.</p>}
      <form action={resendInvite.bind(null, id)}>
        <button className="border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-100">
          Send login invitation
        </button>
      </form>
      <MemberForm action={updateMember.bind(null, id)} member={member} submitLabel="Save changes" />
    </div>
  );
}
