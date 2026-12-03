import Image from "next/image";
import Link from "next/link";
import { applyFilters, filterOptions, lowestPrice, parseFilters, type SearchParams } from "@/lib/catalog";
import { formatMoney, type ProductRow } from "@/lib/shop";
import CartLink from "@/app/(site)/shop/_components/CartLink";
import FilterBar from "./FilterBar";
import ListPagination from "@/components/ListPagination";
import { pageHref, pageParam, paging } from "@/lib/paging";

const PAGE_SIZE = 24;

function ProductCard({ product }: { product: ProductRow }) {
  const swatches = filterOptions([product]).colors.filter((c) => c.code);
  const prices = new Set(product.variants.map((v) => v.priceCents));

  return (
    <Link href={`/shop/${product.slug}`} className="group space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-xs bg-gray-100">
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {!product.variants.some((v) => v.stock > 0) && (
          <span className="absolute left-2 top-2 bg-white px-2 py-1 text-xs font-medium text-[#1E1E1E]">Sold out</span>
        )}
      </div>
      <div className="space-y-1">
        <h2 className="font-outfit text-lg leading-tight text-[#1E1E1E] group-hover:text-[#4A5DF9]">{product.name}</h2>
        <p className="text-[#1E1E1E]/60">
          {prices.size > 1 && "From "}
          {formatMoney(lowestPrice(product))}
        </p>
        {swatches.length > 0 && (
          <div className="flex gap-1.5 pt-1">
            {swatches.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="size-4 rounded-full border border-black/20"
                style={{ backgroundColor: c.code! }}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

/** Filters, sorting and the grid, shared by /shop and /collections/…. */
export default function ProductListing({
  products,
  params,
  path,
}: {
  products: ProductRow[];
  params: SearchParams;
  path: string; // this page's address, for the page links
}) {
  const filters = parseFilters(params);
  const matching = applyFilters(products, filters);
  const { page, totalPages, from, to } = paging(pageParam(params.page), matching.length, PAGE_SIZE);
  const shown = matching.slice(from, to + 1);

  return (
    <section className="mx-auto max-w-[1600px] px-5 py-8 sm:px-6 md:px-10 md:pb-24">
      <div className="mb-6 flex justify-end">
        <CartLink />
      </div>
      <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <FilterBar options={filterOptions(products)} filters={filters} />

        <div className="space-y-5">
          <p className="text-sm text-[#1E1E1E]/60" role="status">
            {matching.length} product{matching.length === 1 ? "" : "s"}
          </p>
          {shown.length === 0 ? (
            <p className="border-y border-gray-200 py-10 text-[#1E1E1E]/60">
              {products.length ? "Nothing matches these filters." : "Nothing here yet. Check back soon."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
              {shown.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
          <ListPagination page={page} totalPages={totalPages} hrefFor={(p) => pageHref(path, params, p)} className="pt-6" />
        </div>
      </div>
    </section>
  );
}
