"use client";

import { useEffect, useState } from "react";
import { Check, ThumbsDown, ThumbsUp } from "lucide-react";
import { submitTrekFeedback } from "@/app/actions/feedback";

const REASONS = ["Getting there", "Permits", "Prices", "Gear", "Safety", "Other"] as const;

const storageKey = (poiId: number) => `mht:trek-feedback:${poiId}`;

/**
 * Compact "was this guide helpful?" row. One vote per visitor (server-side
 * cookie), stored in `ContentFeedback`; the click is remembered locally too so
 * a returning reader sees their answer instead of the buttons.
 */
export default function TrekFeedback({ poiId }: { poiId: number }) {
  const [sent, setSent] = useState(false);
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [showReasons, setShowReasons] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey(poiId));
      if (stored === "yes" || stored === "no") {
        // Syncing with an external store (localStorage) after mount — this is the
        // one legitimate place to read it without risking a hydration mismatch.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setHelpful(stored === "yes");
        setSent(true);
      }
    } catch {
      // private mode / storage disabled — buttons still work
    }
  }, [poiId]);

  async function send(value: boolean, reasons: string[]) {
    setHelpful(value);
    setSent(true);
    setError(false);
    setPending(true);

    const result = await submitTrekFeedback({ poiId, helpful: value, reasons });

    setPending(false);
    if (!result.ok) {
      setSent(false);
      setError(true);
      return;
    }

    try {
      window.localStorage.setItem(storageKey(poiId), value ? "yes" : "no");
    } catch {
      // ignore
    }
  }

  function reset() {
    setSent(false);
    setHelpful(null);
    setShowReasons(false);
    setSelected([]);
    setError(false);
  }

  function toggleReason(reason: string) {
    const next = selected.includes(reason)
      ? selected.filter((item) => item !== reason)
      : [...selected, reason];
    setSelected(next);
    void send(false, next);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-slate-500">
      {sent ? (
        <>
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
            <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
            {helpful === false ? "Thanks — noted" : "Thanks for the feedback"}
          </span>
          <button
            type="button"
            onClick={reset}
            className="font-semibold text-sky-600 hover:underline"
          >
            Change
          </button>
        </>
      ) : (
        <>
          <span className="font-semibold text-slate-600">Was this guide helpful?</span>
          <button
            type="button"
            onClick={() => void send(true, [])}
            disabled={pending}
            aria-pressed={helpful === true}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden /> Yes
          </button>
          <button
            type="button"
            onClick={() => {
              setShowReasons(true);
              void send(false, []);
            }}
            disabled={pending}
            aria-pressed={helpful === false}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden /> Not quite
          </button>
        </>
      )}

      {showReasons && (
        <div className="flex w-full flex-wrap items-center gap-1.5">
          <span>What was missing?</span>
          {REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => toggleReason(reason)}
              aria-pressed={selected.includes(reason)}
              className={`rounded-full border px-2 py-0.5 font-semibold transition ${
                selected.includes(reason)
                  ? "border-sky-200 bg-sky-50 text-sky-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {reason}
            </button>
          ))}
        </div>
      )}

      {error && (
        <span role="status" className="w-full font-semibold text-rose-600">
          Couldn&apos;t save that — please try again.
        </span>
      )}
    </div>
  );
}
