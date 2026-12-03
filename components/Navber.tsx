"use client";

import { useState, useId, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";

import AccountMenu, { MobileAccount, type NavAccount } from "./AccountMenu";
import NavCart from "./NavCart";
import { getNavAccount } from "@/app/(site)/account/actions";
import { handleAnchorClick } from "@/lib/Smoothscroll";

gsap.registerPlugin(ScrollSmoother);

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "Shop", href: "/shop" },
  { label: "Featured Business", href: "/blogs" },
  { label: "Community Requests", href: "/community-requests" },
  { label: "Contact", href: "/contact" },
];

const EASE = [0.16, 1, 0.3, 1] as const;

const NavLink = ({
  label,
  href,
  onClick,
}: {
  label: string;
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      onClick={(e) => onClick?.(e, href)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative inline-block py-1"
    >
      <motion.span
        className="inline-block"
        animate={{ y: hovered ? -2 : 0, color: hovered ? "#ffffff" : "rgba(255,255,255,0.8)" }}
        transition={{ duration: 0.3, ease: EASE }}
      >
        {label}
      </motion.span>
      <motion.span
        className="absolute left-0 -bottom-0.5 h-px w-full bg-white origin-center"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: hovered ? 1 : 0 }}
        transition={{ duration: 0.35, ease: EASE }}
      />
    </Link>
  );
};

const Navber = () => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const mobilePanelId = useId();

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  // Who is signed in. Re-checked after navigation, which follows every login and logout.
  const [account, setAccount] = useState<NavAccount | null | undefined>(undefined);
  const [accountVersion, setAccountVersion] = useState(0); // bumped when the profile photo changes
  useEffect(() => {
    const bump = () => setAccountVersion((v) => v + 1);
    window.addEventListener("sbc-account", bump);
    return () => window.removeEventListener("sbc-account", bump);
  }, []);
  useEffect(() => {
    let current = true;
    getNavAccount()
      .then((result) => current && setAccount(result))
      .catch(() => current && setAccount(null));
    return () => {
      current = false;
    };
  }, [pathname, accountVersion]);

  // Slides away while scrolling down so it doesn't cover the page, and returns on scrolling up.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      onFocusCapture={() => setHidden(false)} // keyboard users must be able to see what they reach
      className={`fixed inset-x-0 top-0 z-100 border-b border-white/10 bg-[#141414]/95 backdrop-blur-[10px] transition-transform duration-300 ${hidden && !open ? "-translate-y-full" : "translate-y-0"}`}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-2.5 sm:px-6 md:px-10">
        <Link href="/" className="shrink-0">
          <Image
            loading="eager"
            width={135}
            height={40}
            src="/SBC-Logo.svg"
            alt="Brand Logo"
            className="w-24 sm:w-28 h-auto"
          />
        </Link>

        <div className="hidden xl:flex flex-1 items-center justify-end gap-12">
          <nav>
            <ul className="text-white/80 flex items-center gap-6 whitespace-nowrap text-sm font-manrope font-medium leading-[120%]">
              {navLinks.map((link) => (
                <li key={link.label}>
                  <NavLink label={link.label} href={link.href} onClick={(e) => handleAnchorClick(e, link.href)} />
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-4">
            <NavCart />
            <AccountMenu account={account} />
          </div>
        </div>

        <div className="flex items-center gap-3 xl:hidden">
          <NavCart />
          {account === null && (
            <div className="hidden sm:block">
              <AccountMenu account={account} />
            </div>
          )}
          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls={mobilePanelId}
            onClick={() => setOpen((v) => !v)}
            className="relative z-10 flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 bg-white/10 backdrop-blur-[10px]"
          >
            <motion.span animate={{ rotate: open ? 45 : 0, y: open ? 6 : 0 }} className="block h-px w-5 bg-white" />
            <motion.span animate={{ opacity: open ? 0 : 1 }} className="block h-px w-5 bg-white" />
            <motion.span animate={{ rotate: open ? -45 : 0, y: open ? -6 : 0 }} className="block h-px w-5 bg-white" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id={mobilePanelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-white/10 xl:hidden"
          >
            <motion.nav
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 10, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE, delay: 0.05 }}
              className="p-4"
            >
              <ul className="flex flex-col gap-1 text-white/80 text-sm font-manrope font-medium">
                {navLinks.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      onClick={(e) => handleAnchorClick(e, link.href)}
                      className="block py-3 px-2 transition-colors hover:text-white hover:bg-white/5"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-2">
                  <MobileAccount account={account} />
                </li>
              </ul>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navber;
