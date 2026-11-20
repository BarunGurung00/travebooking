"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreVertical, ArrowRight, Pencil, Trash2, Eye } from "lucide-react";
import PlanCover from "@/app/components/plans/PlanCover";
import ConfirmDelete from "@/app/components/plans/ConfirmDelete";

export type PlanCardData = {
  id: string;
  title: string;
  coverImage: string;
  createdAt: string;
  days: number;
  status: string;
};

export default function PlanCard({ plan }: { plan: PlanCardData }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/plans/${plan.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Delete failed (${res.status})`);
      }
      setConfirmOpen(false);
      router.refresh();
    } catch (e: any) {
      setError(e?.message || "Could not delete this plan");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative group bg-white rounded-3xl border border-slate-200 overflow-hidden hover:shadow-lg transition">
      <Link href={`/Profile/plans/${plan.id}`} className="block">
        <div className="h-40 relative overflow-hidden">
          <PlanCover src={plan.coverImage} alt={plan.title} className="h-40 w-full" rounded="rounded-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 min-w-0 pr-8">
            <h3 className="font-extrabold text-slate-900 text-lg line-clamp-1">{plan.title}</h3>
            {plan.status === "draft" && (
              <span className="shrink-0 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wide">
                Draft
              </span>
            )}
          </div>

          <div className="mt-2 flex items-center gap-4 text-xs font-semibold text-slate-500">
            <span>{plan.days} Days</span>
            <span>Nepal</span>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sky-600 font-bold text-sm">
            View Itinerary <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
          </div>
        </div>
      </Link>

      {/* Overflow menu — kept outside the link so the buttons are valid */}
      <div className="absolute top-3 right-3 z-20">
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          aria-label="Plan actions"
          className="p-1.5 rounded-full bg-white/90 backdrop-blur text-slate-700 shadow hover:bg-white transition"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMenuOpen(false);
              }}
            />
            <div className="absolute right-0 top-full mt-1 z-40 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              <Link
                href={`/Profile/plans/${plan.id}`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="w-3.5 h-3.5" /> View
              </Link>
              <Link
                href={`/Profile/plans/${plan.id}/edit`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 border-t border-slate-100"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Link>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 border-t border-slate-100"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </>
        )}
      </div>

      <ConfirmDelete
        isOpen={confirmOpen}
        isBusy={deleting}
        title={`Delete "${plan.title}"?`}
        description={
          error
            ? error
            : "This plan will be permanently deleted and can't be recovered. The trek itself stays on the site — you can personalize it again anytime."
        }
        onCancel={() => {
          if (!deleting) {
            setConfirmOpen(false);
            setError(null);
          }
        }}
        onConfirm={remove}
      />
    </div>
  );
}
