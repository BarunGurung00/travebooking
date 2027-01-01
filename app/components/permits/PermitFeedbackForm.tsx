"use client";

import { useState } from "react";
import { Send } from "lucide-react";

const TYPES = [
  { key: "wrong_price", label: "Wrong Price" },
  { key: "rule_changed", label: "Rule Changed" },
  { key: "office_hours", label: "Office / Hours" },
  { key: "broken_link", label: "Broken Link" },
] as const;

type FeedbackType = (typeof TYPES)[number]["key"];

export default function PermitFeedbackForm({ permitSlug }: { permitSlug: string }) {
  const [type, setType] = useState<FeedbackType | "">("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!type || note.trim().length < 3) return;

    setState("sending");
    setMessage("");

    try {
      const res = await fetch("/api/permits/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permitSlug, type, note }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Could not send your update.");
      }
      setState("sent");
      setNote("");
      setType("");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Could not send your update.");
    }
  }

  if (state === "sent") {
    return (
      <p className="text-sm text-emerald-700">
        Thanks — we&apos;ll review this and update the page if needed.
      </p>
    );
  }

  return (
    <form onSubmit={submit}>
      <div className="flex flex-wrap gap-2">
        {TYPES.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setType(item.key)}
            aria-pressed={type === item.key}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
              type === item.key
                ? "border-sky-300 bg-sky-50 text-sky-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="mt-3 block">
        <span className="sr-only">What changed?</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="What changed, or what did you find?"
          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-400"
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={!type || note.trim().length < 3 || state === "sending"}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden />
          {state === "sending" ? "Sending…" : "Send update"}
        </button>
        {state === "error" && <p className="text-xs text-red-600">{message}</p>}
      </div>
    </form>
  );
}
