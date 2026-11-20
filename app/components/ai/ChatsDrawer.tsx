"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, MessageSquare, Trash2, Check } from "lucide-react";
import ConfirmDelete from "@/app/components/plans/ConfirmDelete";

type ChatRow = { id: string; title: string; planId: string | null; updatedAt: string };

/**
 * Chats drawer. The list is fetched only when the drawer opens, never on page
 * load, and deleting a chat leaves any saved plan untouched.
 */
export default function ChatsDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const [chats, setChats] = useState<ChatRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ChatRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    fetch("/api/chats")
      .then((r) => (r.ok ? r.json() : { chats: [] }))
      .then((d) => setChats(Array.isArray(d?.chats) ? d.chats : []))
      .catch(() => setChats([]))
      .finally(() => setLoading(false));
  }, [isOpen]);

  const remove = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/chats/${pendingDelete.id}`, { method: "DELETE" });
      if (res.ok) setChats((prev) => prev.filter((c) => c.id !== pendingDelete.id));
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <aside className="relative w-[300px] max-w-[85vw] h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-200">
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100">
          <h2 className="text-sm font-black text-slate-900">AI Assistant</h2>
          <button onClick={onClose} aria-label="Close chats" className="p-1.5 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <button
          onClick={() => {
            onClose();
            router.push("/PlanWithAI");
          }}
          className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 border-b border-slate-100"
        >
          <Plus className="w-4 h-4" /> New chat
        </button>

        <p className="px-4 pt-4 pb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">Recents</p>

        <div className="flex-1 overflow-y-auto">
          {loading && <p className="px-4 py-3 text-xs text-slate-400">Loading…</p>}
          {!loading && chats.length === 0 && (
            <p className="px-4 py-3 text-xs text-slate-400">No conversations yet.</p>
          )}

          {chats.map((chat) => (
            <div key={chat.id} className="group flex items-center gap-2 px-4 py-3 border-b border-slate-100 hover:bg-slate-50">
              <button
                onClick={() => {
                  onClose();
                  router.push(`/PlanWithAI/chat/${chat.id}`);
                }}
                className="flex items-center gap-2 min-w-0 flex-1 text-left"
              >
                <MessageSquare className="w-4 h-4 shrink-0 text-slate-400" />
                <span className="text-xs font-semibold text-slate-800 truncate">{chat.title}</span>
                {chat.planId && (
                  <span title="Saved to a plan" className="shrink-0 text-emerald-600">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>

              <button
                onClick={() => setPendingDelete(chat)}
                aria-label={`Delete ${chat.title}`}
                className="shrink-0 p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <ConfirmDelete
        isOpen={!!pendingDelete}
        isBusy={deleting}
        title="Delete chat?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" and its messages will be removed. Any plan you saved from it stays in My Plans.`
            : ""
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={remove}
      />
    </div>
  );
}
