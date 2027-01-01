import Link from "next/link";

export type PermitPaginationLink = { label: string; href: string };

/**
 * Bottom navigation for category/subcategory pages: a back link plus
 * previous/next links, labelled with the destination names so "next" is
 * unambiguous on a branching tree.
 */
export default function PermitPagination({
  back,
  previous,
  next,
}: {
  back: PermitPaginationLink;
  previous?: PermitPaginationLink | null;
  next?: PermitPaginationLink | null;
}) {
  return (
    <nav
      aria-label="Permit pages"
      className="mt-8 border-t border-slate-200 pt-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={back.href}
          className="text-sm font-bold text-sky-600 hover:text-sky-800 hover:underline"
        >
          ← {back.label}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {previous && (
            <Link
              href={previous.href}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
            >
              <span className="text-slate-400">Previous: </span>
              {previous.label}
            </Link>
          )}
          {next && (
            <Link
              href={next.href}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
            >
              <span className="text-slate-400">Next: </span>
              {next.label} <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
