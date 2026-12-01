import { redirect } from "next/navigation";
import { login } from "@/app/admin/actions";
import { isAdmin } from "@/lib/admin-auth";
import { safeNext } from "@/lib/safe-next";

export const metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

const input = "w-full border border-gray-300 px-4 py-3 text-sm text-[#1E1E1E] outline-none focus:border-[#4A5DF9]";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; redirect?: string }> }) {
  const params = await searchParams;
  const target = safeNext(params.redirect, "/admin/dashboard");
  if (await isAdmin()) redirect(target);
  const { error } = params;

  return (
    <form action={login} className="space-y-3">
      <h1 className="text-2xl font-medium text-[#1E1E1E]">Admin sign in</h1>
      <input type="hidden" name="redirect" value={target} />
      <input name="email" type="email" required autoFocus autoComplete="email" placeholder="Email" className={input} />
      <input
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Password"
        className={input}
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          Wrong email or password, or not an admin account.
        </p>
      )}
      <button className="w-full bg-[#4A5DF9] px-4 py-3 text-sm font-medium text-white">Sign in</button>
    </form>
  );
}
