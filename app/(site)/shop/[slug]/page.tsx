import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ShopBreadcrumb from "@/components/shop/ShopBreadcrumb";
import { categoryChain, categoryHref } from "@/lib/catalog";
import { getCategories } from "@/lib/catalog-data";
import { publicDb } from "@/lib/supabase/public";
import { PRODUCT_COLUMNS, type ProductRow } from "@/lib/shop";
import CartLink from "../_components/CartLink";
import ProductView from "./_components/ProductView";

type Props = { params: Promise<{ slug: string }> };

const getProduct = cache(async (slug: string) => {
  const { data } = await publicDb()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle()
    .throwOnError();
  return data as unknown as ProductRow | null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description: product.description.slice(0, 160) || product.name,
    alternates: { canonical: `/shop/${product.slug}` },
    openGraph: { images: product.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const categories = await getCategories();

  return (
    <main>
      <section className="mx-auto max-w-[1600px] px-5 sm:px-6 md:px-10 pt-24 sm:pt-28 md:pt-32">
        <div className="space-y-8 px-4 pb-14 sm:px-6 md:pb-25">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <ShopBreadcrumb
              crumbs={[
                { label: "Home", href: "/" },
                { label: "Shop", href: "/shop" },
                ...categoryChain(categories, product.categoryId).map((c) => ({
                  label: c.name,
                  href: categoryHref(categories, c.id),
                })),
                { label: product.name },
              ]}
            />
            <CartLink />
          </div>
          <ProductView key={product.id} product={product} />
        </div>
      </section>
    </main>
  );
}
