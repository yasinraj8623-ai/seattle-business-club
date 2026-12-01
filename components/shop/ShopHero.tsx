import Image from "next/image";
import Link from "next/link";
import ShopBreadcrumb, { type Crumb } from "./ShopBreadcrumb";

type Props = {
  title: string;
  description: string;
  crumbs: Crumb[];
  links?: { label: string; href: string }[];
};

export default function ShopHero({ title, description, crumbs, links = [] }: Props) {
  return (
    <header className="relative isolate overflow-hidden bg-[#141414] text-white">
      <Image src="/images/bg-featured-section.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-black/75" />

      <div className="mx-auto max-w-[1600px] space-y-5 px-5 pb-12 pt-28 sm:px-6 md:px-10 md:pb-16 md:pt-32">
        <ShopBreadcrumb crumbs={crumbs} dark />
        <div className="space-y-3">
          <h1 className="font-outfit text-4xl font-medium leading-[110%] tracking-[-0.6px] md:text-5xl">{title}</h1>
          <p className="max-w-xl text-white/70">{description}</p>
        </div>
        {links.length > 0 && (
          <nav aria-label="Collections" className="flex flex-wrap gap-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border border-white/25 bg-white/5 px-4 py-2 text-sm hover:border-white hover:bg-white/15"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
