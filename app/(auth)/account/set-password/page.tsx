import PasswordForm from "@/components/auth/PasswordForm";
import { requireViewer } from "@/lib/viewer";

export const metadata = { title: "Set password", robots: { index: false } };

export default async function SetPasswordPage() {
  const viewer = await requireViewer("/account/set-password");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-medium text-[#1E1E1E]">Choose your password</h1>
      <p className="text-sm text-[#1E1E1E]/60">{viewer.email}</p>
      <PasswordForm />
    </div>
  );
}
