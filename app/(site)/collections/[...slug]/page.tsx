import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductListing from "@/components/shop/ProductListing";
import ShopHero from "@/components/shop/ShopHero";
import { categoryChain, categoryHref, findCategory, type SearchParams } from "@/lib/catalog";
import { getCategories, getProducts } from "@/lib/catalog-data";

// /collections/apparel, /collections/apparel/hoodies, and deeper.
type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const categories = await getCategories();
  const category = findCategory(categories, (await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `${category.name} from the Seattle Business Club shop.`,
    alternates: { canonical: categoryHref(categories, category.id) },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const categories = await getCategories();
  const category = findCategory(categories, (await params).slug);
  if (!category) notFound();

  const chain = categoryChain(categories, category.id);
  // A parent collection includes everything underneath it.
  const products = await getProducts(categories.filter((c) => c.path.startsWith(category.path)).map((c) => c.id));

  return (
    <main>
      <ShopHero
        title={category.name}
        description={`Browse ${category.name.toLowerCase()} from the club shop.`}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          ...chain.map((c) => ({
            label: c.name,
            href: c.id === category.id ? undefined : categoryHref(categories, c.id),
          })),
        ]}
        links={categories
          .filter((c) => c.parentId === category.id)
          .map((c) => ({ label: c.name, href: categoryHref(categories, c.id) }))}
      />
      <ProductListing products={products} params={await searchParams} path={categoryHref(categories, category.id)} />
    </main>
  );
}
