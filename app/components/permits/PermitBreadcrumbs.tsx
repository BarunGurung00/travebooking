import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type PermitCrumb = { label: string; href?: string };

/** Shared breadcrumb trail for the category, subcategory and permit pages. */
export default function PermitBreadcrumbs({ items }: { items: PermitCrumb[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:mb-2 sm:gap-2"
    >
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1.5 sm:gap-2">
          {item.href ? (
            <Link href={item.href} className="hover:text-sky-600">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-bold text-slate-800">
              {item.label}
            </span>
          )}
          {index < items.length - 1 && (
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden />
          )}
        </span>
      ))}
    </nav>
  );
}
