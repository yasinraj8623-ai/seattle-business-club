import type { Metadata } from "next";
import ProductListing from "@/components/shop/ProductListing";
import ShopHero from "@/components/shop/ShopHero";
import { categoryHref, type SearchParams } from "@/lib/catalog";
import { getCategories, getProducts } from "@/lib/catalog-data";

export const metadata: Metadata = {
  title: "Shop",
  description: "Seattle Business Club merchandise.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [categories, products, params] = await Promise.all([getCategories(), getProducts(), searchParams]);

  return (
    <main>
      <ShopHero
        title="Club merchandise"
        description="Wear the club. Every piece, in one place."
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop" }]}
        links={categories
          .filter((c) => c.parentId === null)
          .map((c) => ({ label: c.name, href: categoryHref(categories, c.id) }))}
      />
      <ProductListing products={products} params={params} path="/shop" />
    </main>
  );
}
