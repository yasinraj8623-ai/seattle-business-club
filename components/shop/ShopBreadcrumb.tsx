import { Fragment } from "react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/shadcn/breadcrumb";

export type Crumb = { label: string; href?: string };

/** The last crumb is the current page and has no link. */
export default function ShopBreadcrumb({ crumbs, dark = false }: { crumbs: Crumb[]; dark?: boolean }) {
  return (
    <Breadcrumb>
      <BreadcrumbList className={dark ? "text-sm text-white/60" : "text-sm"}>
        {crumbs.map((crumb, i) => (
          <Fragment key={`${crumb.label}-${i}`}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {crumb.href ? (
                <BreadcrumbLink render={<Link href={crumb.href} />} className={dark ? "hover:text-white" : undefined}>
                  {crumb.label}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className={dark ? "text-white" : undefined}>{crumb.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
