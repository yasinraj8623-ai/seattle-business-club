import Image from "next/image";
import Link from "next/link";

// Sign-in screens: brand and form only, without the site header and footer.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#141414] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(74,93,249,0.28)_0%,transparent_100%)] px-5 py-12">
      <Link href="/" aria-label="Seattle Business Club home">
        <Image src="/SBC-Logo.svg" alt="Seattle Business Club" width={180} height={54} priority className="h-auto w-44" />
      </Link>

      <div className="w-full max-w-sm border border-gray-200 bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-8">
        {children}
      </div>

      <Link href="/" className="text-sm text-white/60 hover:text-white">
        ← Back to website
      </Link>
    </main>
  );
}
