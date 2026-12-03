import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/shadcn/pagination";

type Props = {
  page: number;
  totalPages: number;
  /** Server pages: the address of a page. */
  hrefFor?: (page: number) => string;
  /** Client lists: called instead of following a link. */
  onPage?: (page: number) => void;
  className?: string;
};

/** First, last, and the pages around the current one, with gaps shown as "…". */
function pageList(page: number, total: number): (number | "gap")[] {
  const wanted = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...wanted].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["gap" as const, p] : [p]));
}

/** shadcn pagination for any list. Renders nothing when everything fits on one page. */
export default function ListPagination({ page, totalPages, hrefFor, onPage, className }: Props) {
  if (totalPages <= 1) return null;

  const link = (target: number) =>
    onPage
      ? {
          href: "#",
          onClick: (e: React.MouseEvent) => {
            e.preventDefault();
            onPage(target);
          },
        }
      : { href: hrefFor?.(target) ?? "#" };
  const disabled = "pointer-events-none opacity-40";

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            {...link(Math.max(1, page - 1))}
            aria-disabled={page === 1}
            className={page === 1 ? disabled : undefined}
          />
        </PaginationItem>
        {pageList(page, totalPages).map((p, i) =>
          p === "gap" ? (
            <PaginationItem key={`gap-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink {...link(p)} isActive={p === page}>
                {p}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <PaginationNext
            {...link(Math.min(totalPages, page + 1))}
            aria-disabled={page === totalPages}
            className={page === totalPages ? disabled : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
