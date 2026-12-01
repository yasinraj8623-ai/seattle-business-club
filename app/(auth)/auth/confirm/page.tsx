import Link from "next/link";
import { confirmLink } from "./actions";

export const metadata = { title: "Confirm", robots: { index: false }, referrer: "no-referrer" as const };

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; expired?: string }>;
}) {
  const { token_hash, type, expired } = await searchParams;

  return (
    <div className="space-y-4 text-center text-[#1E1E1E]">
      <h1 className="text-xl font-semibold">Confirm your link</h1>
        {expired || !token_hash || !type ? (
          <>
            <p>This link has expired or was already used.</p>
            <Link href="/account/login" className="text-[#4A5DF9] underline">
              Go to member login and choose “Forgot password”
            </Link>
          </>
        ) : (
          <form action={confirmLink} className="space-y-3">
            <input type="hidden" name="token_hash" value={token_hash} />
            <input type="hidden" name="type" value={type} />
            <p>Continue to choose your password.</p>
            <button className="w-full bg-[#4A5DF9] px-4 py-3 text-sm font-medium text-white">Continue</button>
          </form>
        )}
    </div>
  );
}
