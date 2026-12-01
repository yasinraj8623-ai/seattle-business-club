import Link from "next/link";
import { formatEventDate } from "@/lib/events";
import { memberCode } from "@/lib/members";
import { requireViewer } from "@/lib/viewer";
import PasswordForm from "@/components/auth/PasswordForm";
import AvatarUpload from "./_components/AvatarUpload";
import ProfileForm from "./_components/ProfileForm";
import { signOut } from "./actions";

export const metadata = { title: "My profile", robots: { index: false } };

export default async function AccountPage() {
  const viewer = await requireViewer();
  const { member } = viewer;

  const facts = member
    ? [
        ["Member no.", memberCode(member.memberNumber)],
        ["Membership", member.tier],
        ["Status", member.status],
        ["Joined", formatEventDate(member.joinedOn).label],
        ["Renews", member.renewsOn ? formatEventDate(member.renewsOn).label : "—"],
      ]
    : [];

  return (
    <main>
      <section className="mx-auto max-w-3xl space-y-8 px-5 pb-20 pt-28 sm:pt-32 text-[#1E1E1E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {member ? (
              <AvatarUpload photo={member.photo} initial={member.fullName[0].toUpperCase()} />
            ) : (
              <span className="flex size-20 items-center justify-center rounded-full bg-[#4A5DF9]/10 text-3xl font-semibold text-[#4A5DF9]">
                {viewer.email[0].toUpperCase()}
              </span>
            )}
            <div>
              <h1 className="text-2xl font-medium">{member?.fullName ?? "Admin account"}</h1>
              <p className="text-sm text-[#1E1E1E]/60">{viewer.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/account/orders" className="border border-gray-300 px-4 py-2 text-sm">
              My orders
            </Link>
            <form action={signOut}>
              <button className="border border-gray-300 px-4 py-2 text-sm">Log out</button>
            </form>
          </div>
        </div>

        {member ? (
          <>
            <dl className="grid grid-cols-2 gap-4 border border-gray-200 p-5 sm:grid-cols-5">
              {facts.map(([term, value]) => (
                <div key={term}>
                  <dt className="text-xs uppercase tracking-wide text-[#1E1E1E]/60">{term}</dt>
                  <dd className="capitalize">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-3">
              <h2 className="text-lg font-medium">Profile</h2>
              <p className="text-sm text-[#1E1E1E]/60">To change your name or email, contact the club.</p>
              <ProfileForm member={member} />
            </div>
          </>
        ) : (
          <p className="text-[#1E1E1E]/60">This is an admin account without a member profile.</p>
        )}

        <details className="border-t border-gray-200 pt-5">
          <summary className="cursor-pointer text-sm text-[#4A5DF9]">Change password</summary>
          <div className="mt-3 max-w-sm">
            <PasswordForm />
          </div>
        </details>
      </section>
    </main>
  );
}
