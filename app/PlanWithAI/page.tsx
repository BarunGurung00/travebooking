"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Send, Calendar, Users, Clock, Minus, Plus, X, Check, ArrowRight, ChevronLeft, ChevronRight, Menu } from "lucide-react";
import PlanCover from "@/app/components/plans/PlanCover";
import ChatsDrawer from "@/app/components/ai/ChatsDrawer";
import { SAMPLE_PLANS } from "@/app/data/sample-plans";

type RecentPlan = {
  id: string;
  title: string;
  coverImage: string;
  destination: string | null;
  createdAt: string;
  days: number;
};

type Prefs = {
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  travelersSet: boolean;
};

const DEFAULT_PREFS: Prefs = { startDate: "", endDate: "", adults: 2, children: 0, travelersSet: false };
const PREFS_KEY = "mht_ai_prefs";

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function shortDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Single-panel month grid with range selection. Past days are disabled. */
function MonthCalendar({
  startDate,
  endDate,
  onPick,
}: {
  startDate: string;
  endDate: string;
  onPick: (iso: string) => void;
}) {
  const [month, setMonth] = useState<Date>(() => {
    const base = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leading = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const cells: (Date | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];

  const shift = (delta: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => shift(-1)} aria-label="Previous month" className="p-1.5 rounded-lg hover:bg-slate-100">
          <ChevronLeft className="w-4 h-4 text-slate-600" />
        </button>
        <p className="text-xs font-bold text-slate-900">
          {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </p>
        <button onClick={() => shift(1)} aria-label="Next month" className="p-1.5 rounded-lg hover:bg-slate-100">
          <ChevronRight className="w-4 h-4 text-slate-600" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="text-center text-[10px] font-bold text-slate-400 py-1">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((date, i) => {
          if (!date) return <span key={`e-${i}`} />;

          const iso = toISO(date);
          const isPast = date < today;
          const isStart = iso === startDate;
          const isEnd = iso === endDate;
          const inRange = !!startDate && !!endDate && iso > startDate && iso < endDate;

          return (
            <button
              key={iso}
              disabled={isPast}
              onClick={() => onPick(iso)}
              className={`h-8 rounded-lg text-[11px] font-bold transition ${
                isStart || isEnd
                  ? "bg-sky-600 text-white"
                  : inRange
                    ? "bg-sky-100 text-sky-800"
                    : isPast
                      ? "text-slate-300 cursor-not-allowed"
                      : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function PlanWithAIPage() {
  const router = useRouter();
  const [openPanel, setOpenPanel] = useState<"dates" | "travelers" | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [recents, setRecents] = useState<RecentPlan[]>([]);
  const [showRecents, setShowRecents] = useState(false);
  const [isChatsOpen, setIsChatsOpen] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/plans")
      .then((r) => (r.ok ? r.json() : { plans: [] }))
      .then((d) => {
        if (!cancelled) setRecents(Array.isArray(d?.plans) ? d.plans : []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const datesLabel = (() => {
    if (!prefs.startDate) return "Dates";
    const start = shortDate(prefs.startDate);
    if (!prefs.endDate || prefs.endDate === prefs.startDate) return start;
    return `${start} – ${shortDate(prefs.endDate)}`;
  })();

  const travelersLabel = (() => {
    if (!prefs.travelersSet) return "Travelers";
    const a = `${prefs.adults} adult${prefs.adults === 1 ? "" : "s"}`;
    const c = prefs.children > 0 ? `, ${prefs.children} child${prefs.children === 1 ? "" : "ren"}` : "";
    return `${a}${c}`;
  })();

  /** Range pick: first click = start, second click = end. */
  const pickDate = (iso: string) => {
    setPrefs((p) => {
      if (!p.startDate || (p.startDate && p.endDate)) return { ...p, startDate: iso, endDate: "" };
      if (iso < p.startDate) return { ...p, startDate: iso, endDate: "" };
      return { ...p, endDate: iso };
    });
  };

  /** Any change that leaves 0 travellers snaps back to the default state. */
  const changeTravelers = (key: "adults" | "children", delta: number) => {
    setPrefs((p) => {
      const next = { ...p, [key]: Math.max(0, p[key] + delta) };
      if (next.adults === 0 && next.children === 0) {
        return { ...DEFAULT_PREFS };
      }
      return { ...next, travelersSet: true };
    });
  };



  return (
    <div className="relative min-h-[calc(100vh-64px)] bg-white flex flex-col items-center pt-12 pb-8 px-4 sm:px-6 lg:px-8">
      {/* Chats: same drawer as the chat page */}
      <button
        onClick={() => setIsChatsOpen(true)}
        aria-label="Open chats"
        className="absolute left-3 sm:left-6 top-4 p-2 rounded-full text-slate-700 hover:text-slate-900 hover:bg-slate-200 transition"
      >
        <Menu className="w-6 h-6" />
      </button>

      <div className="max-w-3xl w-full text-center space-y-3 mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-700 tracking-tight leading-tight">
          Plan your trip with MyHimalayanTrip's AI
          <br className="hidden sm:block" /> travel assistant
        </h1>
        <p className="text-slate-700 text-sm sm:text-base max-w-2xl mx-auto">
          Find the best-fit treks, permits, and itineraries from our curated Nepal database.
        </p>
      </div>

      <div className="max-w-[680px] w-full relative mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const query = new FormData(e.currentTarget).get("query");
            if (!query) return;
            const chatId = crypto.randomUUID();
            // Context travels as data, not as text inside the message
            const ctx = {
              startDate: prefs.startDate,
              endDate: prefs.endDate,
              adults: prefs.travelersSet ? prefs.adults : 0,
              children: prefs.travelersSet ? prefs.children : 0,
            };
            localStorage.setItem(`mht_prompt_${chatId}`, String(query));
            localStorage.setItem(`mht_chat_ctx_${chatId}`, JSON.stringify(ctx));
            router.push(`/PlanWithAI/chat/${chatId}?view=chat`);
          }}
          className="relative flex items-center w-full bg-white rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-slate-300 p-2 focus-within:ring-2 focus-within:ring-slate-800 focus-within:border-transparent transition-all"
        >
          <input
            name="query"
            autoComplete="off"
            placeholder="e.g., Plan a 14-day Everest Base Camp trek"
            className="w-full bg-transparent border-none outline-none pl-4 pr-14 py-3 text-slate-700 placeholder:text-slate-500 text-base h-[56px]"
            required
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-900 hover:bg-sky-600 text-white rounded-full flex items-center justify-center transition-colors"
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>

        <div className="mt-3 text-left pl-4">
          <p className="text-xs text-slate-500">Tip: use "@" to mention a place</p>
        </div>
      </div>

      {/* Pills */}
      <div className="relative flex items-center gap-2 mb-10">
        <button
          onClick={() => setOpenPanel(openPanel === "dates" ? null : "dates")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition ${
            prefs.startDate ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" /> {datesLabel}
        </button>

        <button
          onClick={() => setOpenPanel(openPanel === "travelers" ? null : "travelers")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition ${
            prefs.travelersSet ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Users className="w-3.5 h-3.5" /> {travelersLabel}
        </button>

        <button
          onClick={() => setShowRecents((v) => !v)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition ${
            showRecents ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> Recents
        </button>

        {openPanel && <div className="fixed inset-0 z-40" onClick={() => setOpenPanel(null)} />}

        {/* Dates: one calendar */}
        {openPanel === "dates" && (
          <div className="absolute z-50 top-full mt-2 left-0 w-[320px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-slate-900">
                {prefs.startDate ? datesLabel : "Add dates"}
              </p>
              <button onClick={() => setOpenPanel(null)} aria-label="Close" className="p-1 rounded-full hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <MonthCalendar startDate={prefs.startDate} endDate={prefs.endDate} onPick={pickDate} />

            <p className="mt-2 text-[10px] text-slate-400">
              {prefs.startDate && !prefs.endDate ? "Pick an end date, or press Done for a single day." : "Pick a start date."}
            </p>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={() => setPrefs((p) => ({ ...p, startDate: "", endDate: "" }))}
                className="text-[11px] font-bold text-slate-500 hover:text-red-600"
              >
                Clear dates
              </button>
              <button
                onClick={() => setOpenPanel(null)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white text-[11px] font-bold rounded-lg hover:bg-slate-800 transition"
              >
                <Check className="w-3.5 h-3.5" /> Done
              </button>
            </div>
          </div>
        )}

        {/* Travelers */}
        {openPanel === "travelers" && (
          <div className="absolute z-50 top-full mt-2 left-0 w-[300px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-slate-900">Travelers</p>
              <button onClick={() => setOpenPanel(null)} aria-label="Close" className="p-1 rounded-full hover:bg-slate-100">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {[
              { key: "adults" as const, label: "Adults", hint: "Aged 13+" },
              { key: "children" as const, label: "Children", hint: "Aged 2–12" },
            ].map((row) => (
              <div key={row.key} className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{row.label}</p>
                  <p className="text-[11px] text-slate-400">{row.hint}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => changeTravelers(row.key, -1)}
                    disabled={prefs[row.key] === 0}
                    aria-label={`Fewer ${row.label}`}
                    className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-bold text-slate-900">{prefs[row.key]}</span>
                  <button
                    onClick={() => changeTravelers(row.key, 1)}
                    aria-label={`More ${row.label}`}
                    className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            <p className="mt-1 text-[10px] text-slate-400">Drop both to zero to reset to the default.</p>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={() => setPrefs({ ...DEFAULT_PREFS })}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-900"
              >
                Reset
              </button>
              <button
                onClick={() => setOpenPanel(null)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white text-[11px] font-bold rounded-lg hover:bg-slate-800 transition"
              >
                <Check className="w-3.5 h-3.5" /> Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent plans: only after clicking Recents */}
      {showRecents && recents.length > 0 && (
        <div id="recents" className="max-w-[1000px] w-full mb-10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-slate-900">Recent plans</h2>
            <Link href="/Profile/plans" className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {recents.map((plan) => (
              <Link
                key={plan.id}
                href={`/Profile/plans/${plan.id}`}
                className="shrink-0 w-[280px] flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:shadow-md hover:border-slate-300 transition"
              >
                <PlanCover src={plan.coverImage} alt={plan.title} className="w-16 h-16" rounded="rounded-xl" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">{plan.title}</p>
                  <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                    {plan.days} days · {new Date(plan.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {showRecents && recents.length === 0 && (
        <div className="max-w-[1000px] w-full mb-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm font-bold text-slate-700">No saved plans yet</p>
          <p className="text-xs text-slate-500 mt-1">Once you save a plan it shows up here.</p>
        </div>
      )}

      {/* Ready-made plans */}
      <div id="samples" className="max-w-[1200px] w-full flex-1 scroll-mt-24">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">Ready-made plans</h2>
          <p className="text-xs font-semibold text-slate-400">Open one, then make it yours</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SAMPLE_PLANS.map((sample) => (
            <button
              key={sample.slug}
              onClick={() => router.push(`/Profile/plans/new/edit?sample=${sample.slug}`)}
              className="group relative rounded-2xl overflow-hidden text-left h-[280px] sm:h-[300px] shadow-sm hover:shadow-md transition"
            >
              <img
                src={sample.coverImage}
                alt={sample.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {/* only the bottom third is shaded, so the photo stays bright */}
              <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-slate-900/85 via-slate-900/35 to-transparent" />

              <div className="absolute top-3 left-3">
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  {sample.days.length} {sample.days.length === 1 ? "day" : "days"}
                </span>
              </div>

              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-white font-bold text-base leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{sample.title}</p>
                <p className="text-white/90 text-xs mt-1 line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">{sample.summary}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <ChatsDrawer isOpen={isChatsOpen} onClose={() => setIsChatsOpen(false)} />
    </div>
  );
}
