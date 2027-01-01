import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { PERMIT_SUBCATEGORY_ICONS } from "@/lib/permitIcons";

export default function PermitSubCategoryCard({
  categorySlug,
  subcategory,
  permitCount,
}: {
  categorySlug: string;
  subcategory: {
    name: string;
    slug: string;
    description: string | null;
    examples?: string[];
  };
  permitCount: number;
}) {
  const Icon = PERMIT_SUBCATEGORY_ICONS[subcategory.slug] ?? FileText;

  return (
    <Link
      href={`/Nepal-Permits/${categorySlug}/${subcategory.slug}`}
      className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-sky-300 hover:shadow-md transition-all group flex items-start gap-4"
    >
      <div className="w-12 h-12 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
        <Icon className="w-6 h-6 text-sky-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-extrabold text-slate-900">{subcategory.name}</h3>
          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-sky-600 transition-colors shrink-0" />
        </div>
        <p className="text-sm text-slate-500 mt-1">
          {subcategory.description ?? "Yet to be added"}
        </p>
        {subcategory.examples && subcategory.examples.length > 0 && (
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-slate-400">
            Examples: {subcategory.examples.join(", ")}
          </p>
        )}
        <p className="text-xs font-bold text-sky-600 mt-2">
          {permitCount} {permitCount === 1 ? "permit" : "permits"}
        </p>
      </div>
    </Link>
  );
}