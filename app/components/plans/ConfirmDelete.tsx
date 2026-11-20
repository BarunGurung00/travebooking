"use client";

import { Trash2, Loader2 } from "lucide-react";

/**
 * Destructive-action confirmation. Deliberately a real dialog rather than
 * window.confirm: it can name the plan, and it's bigger to hit on a phone.
 */
export default function ConfirmDelete({
  isOpen,
  title,
  description,
  confirmLabel = "Delete",
  isBusy = false,
  onCancel,
  onConfirm,
}: {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  isBusy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onCancel} />

      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900">{title}</h2>
            {description && <p className="mt-1 text-xs leading-relaxed text-slate-600">{description}</p>}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={isBusy}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition disabled:opacity-60"
          >
            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            {isBusy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
