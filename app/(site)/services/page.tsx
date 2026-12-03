import type { Metadata } from "next";
import Link from "next/link";
import CTASection from "@/components/CTASection";
import ShopHero from "@/components/shop/ShopHero";
import ServicesSection from "../_components/ServicesSection";

export const metadata: Metadata = {
  title: "Services",
  description: "Media, community, events and growth support for Seattle businesses.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <main>
      <ShopHero
        title="What we do"
        description="Media, community, events and growth support for the people building Seattle."
        crumbs={[{ label: "Home", href: "/" }, { label: "Services" }]}
      />

      <ServicesSection />

      <CTASection />

      <section className="mx-auto max-w-[1600px] px-5 sm:px-6 md:px-10">
        <div className="flex flex-col items-start justify-between gap-6 border-x border-gray-200 px-4 py-14 sm:px-6 md:flex-row md:items-center md:py-20">
          <div className="space-y-2">
            <h2 className="text-2xl font-medium text-[#1E1E1E] md:text-3xl">Not sure where to start?</h2>
            <p className="text-[#1E1E1E]/60">Tell us about your business and we&rsquo;ll point you in the right direction.</p>
          </div>
          <Link href="/contact" className="bg-[#4A5DF9] px-6 py-3 font-medium text-white">
            Contact us
          </Link>
        </div>
      </section>
    </main>
  );
}
