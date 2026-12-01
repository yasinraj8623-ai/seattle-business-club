"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/(site)/account/actions";
import MagneticLinkButton from "./ui/MagneticLinkButton";

export type NavAccount = { name: string; email: string; photo: string | null; admin: boolean };

const item = "block w-full px-4 py-2.5 text-left text-sm text-white/80 hover:bg-white/5 hover:text-white";

/** account: undefined while checking, null when signed out. */
export default function AccountMenu({ account }: { account: NavAccount | null | undefined }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname; // closes by itself after navigating

  if (account === undefined) return <div className="h-10 w-10" aria-hidden />;

  if (!account) {
    return (
      <div className="flex items-center gap-4 whitespace-nowrap">
        <Link href="/account/login" className="font-manrope text-sm font-medium text-white/80 hover:text-white">
          Log in
        </Link>
        <MagneticLinkButton href="/join">Join the Club</MagneticLinkButton>
      </div>
    );
  }

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpenOn(null);
      }}
      onKeyDown={(e) => e.key === "Escape" && setOpenOn(null)}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="flex items-center gap-2 whitespace-nowrap text-sm text-white"
      >
        {account.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={account.photo} alt="" className="size-9 rounded-full object-cover" />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-[#4A5DF9] font-semibold">
            {account.name[0]?.toUpperCase()}
          </span>
        )}
        <span className="max-w-32 truncate font-manrope font-medium">{account.name.split(" ")[0]}</span>
        <span aria-hidden>▾</span>
      </button>

      {open && (
        <div className="absolute left-0 z-10 mt-2 w-60 border border-white/10 bg-[#1E1E1E] shadow-lg sm:left-auto sm:right-0">
          <div className="border-b border-white/10 px-4 py-3">
            <p className="truncate text-sm font-medium text-white">{account.name}</p>
            <p className="truncate text-xs text-white/60">{account.email}</p>
          </div>
          <Link href="/account" className={item}>
            My profile
          </Link>
          <Link href="/account/orders" className={item}>
            My orders
          </Link>
          {account.admin && (
            <Link href="/admin/dashboard" className={item}>
              Admin panel
            </Link>
          )}
          <form action={signOut}>
            <button className={item}>Log out</button>
          </form>
        </div>
      )}
    </div>
  );
}
