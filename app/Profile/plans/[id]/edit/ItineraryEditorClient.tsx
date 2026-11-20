// app/Profile/plans/[id]/edit/ItineraryEditorClient.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  ArrowLeft, Save, Settings, Plus, ChevronDown, ChevronUp,
  Maximize2, X, Bed, Utensils, Plane, MapPin, StickyNote, ImageIcon, Calendar, GripVertical,
  Bus, Car, Bike, Route, FileCheck,
  Edit2, MapPinned, RotateCcw, List, Map as MapIcon,
} from "lucide-react";
import EditTripModal from "@/app/components/itinerary/EditTripModal";
import AddBlockModal from "@/app/components/itinerary/AddBlockModal";
import AddBlockMenu from "@/app/components/itinerary/AddBlockMenu";
import EditDayModal from "@/app/components/itinerary/EditDayModal";
import PlanCover from "@/app/components/plans/PlanCover";
import CoverPicker from "@/app/components/plans/CoverPicker";
import ConfirmDelete from "@/app/components/plans/ConfirmDelete";
import PhotoEditor from "@/app/components/plans/PhotoEditor";
import { groupDaysByLocation, dayMarkerElement, blockMarkerElement, blocksWithCoords, popupContent } from "@/app/components/plans/dayMarkers";
import { useRouter } from "next/navigation";
import ReorderDays from "@/app/components/itinerary/ReorderDays";
import { Block, BlockType, ItineraryDay, formatDayDate, addDays } from "@/app/data/ebc-itinerary";
import { serializeItinerary } from "@/lib/itinerary";
import DayThumb from "@/app/components/plans/DayThumb";
import { imageForDay } from "@/lib/planCover";


/** Icon per block, respecting the transport mode. */
function blockRowIcon(b: Block) {
  if (b.type === "transport") {
    if (b.mode === "plane") return <Plane className="w-4 h-4" />;
    if (b.mode === "bus") return <Bus className="w-4 h-4" />;
    if (b.mode === "car") return <Car className="w-4 h-4" />;
    if (b.mode === "bike") return <Bike className="w-4 h-4" />;
    return <Route className="w-4 h-4" />;
  }
  if (b.type === "stay") return <Bed className="w-4 h-4" />;
  if (b.type === "food") return <Utensils className="w-4 h-4" />;
  if (b.type === "place") return <MapPin className="w-4 h-4" />;
  // Permit notes read as paperwork, not as a generic sticky note
  if (/permit|fee|tims|acap|entry/i.test(b.title ?? "")) return <FileCheck className="w-4 h-4" />;
  return <StickyNote className="w-4 h-4" />;
}

export type InitialPlan = {
  id: string;
  title: string;
  destination: string;
  description: string;
  coverImage: string;
  startDateISO: string;
  endDateISO: string;
  days: ItineraryDay[];
  /** Set when this plan is an unsaved copy of a trek's demo */
  sourceTrekPoiId?: number | null;
  status?: "draft" | "saved";
  /**
   * Identifies an unsaved starting point ("sample-kathmandu-1-day",
   * "trek-100014"). Without it, every new plan would share one local draft.
   */
  draftScope?: string;
};

export type TripDetails = {
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  description: string;
};

/** Everything worth dirty-checking or stashing in a local draft. */
function makeSnapshot(days: ItineraryDay[], trip: TripDetails, cover: string): string {
  return JSON.stringify({
    t: trip.title,
    d: trip.destination,
    s: trip.startDate,
    x: trip.description,
    c: cover,
    days,
  });
}

export default function ItineraryEditorClient({ initialPlan }: { initialPlan: InitialPlan }) {
  // "new" means nothing has been written yet: the row is created on the first
  // real change (as a draft) or on Save (as a saved plan).
  const router = useRouter();
  const [planId, setPlanId] = useState<string>(initialPlan.id);
  const isNewPlan = planId === "new";
  const draftCreatedRef = useRef(false);
  // Saved plans key by id; unsaved ones key by their scope so a Gokyo draft
  // can never be restored into a Chitwan sample.
  const draftKey = `mht_edit_draft_${initialPlan.draftScope ?? planId}`;
  const draftPlanIdKey = initialPlan.draftScope ? `mht_newplan_id_${initialPlan.draftScope}` : null;

  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripDetails, setTripDetails] = useState<TripDetails>({
    title: initialPlan.title,
    destination: initialPlan.destination,
    startDate: initialPlan.startDateISO,
    endDate: initialPlan.endDateISO,
    description: initialPlan.description,
  });

  const [itinerary, setItinerary] = useState<ItineraryDay[]>(initialPlan.days);
  const [coverImage, setCoverImage] = useState<string>(initialPlan.coverImage);
  const [isCoverPickerOpen, setIsCoverPickerOpen] = useState(false);
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [pendingBlockDelete, setPendingBlockDelete] = useState<{ dayId: number; block: Block } | null>(null);
  const [photoTarget, setPhotoTarget] = useState<
    { kind: "block"; dayId: number; block: Block } | { kind: "day"; dayId: number } | null
  >(null);
  const [showRearrangeHint, setShowRearrangeHint] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);                 // local draft resolved
  const [draftRestored, setDraftRestored] = useState(false); // banner
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [lastSaved, setLastSaved] = useState<string>(() =>
    makeSnapshot(
      initialPlan.days,
      {
        title: initialPlan.title,
        destination: initialPlan.destination,
        startDate: initialPlan.startDateISO,
        endDate: initialPlan.endDateISO,
        description: initialPlan.description,
      },
      initialPlan.coverImage
    )
  );
  const [activeDay, setActiveDay] = useState(1);
  const [openDay, setOpenDay] = useState<number | null>(1);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mobileView, setMobileView] = useState<"itinerary" | "map">("itinerary"); // NEW: mobile shell

  // Block Logic State
  const [blockModalType, setBlockModalType] = useState<BlockType | null>(null);
  const [editingBlock, setEditingBlock] = useState<{ dayId: number; block: Block } | null>(null);

  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const [selectedDay, setSelectedDay] = useState<ItineraryDay | null>(null);
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);

  // 2. Map Initialization
  useEffect(() => {
    if (map.current || !mapContainer.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || "";
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [86.7140, 27.8069],
      zoom: 8,
      attributionControl: false,
    });
    return () => { if (map.current) { map.current.remove(); map.current = null; } };
  }, []);

  // 3. Update Map Pins
  useEffect(() => {
    if (!map.current) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    // Only show pins for days that are not deleted
    const visibleDays = itinerary.filter((d) => !d.isDeleted);

    // Amber dots for the stops inside the active day
    const activeDayObj = visibleDays.find((d) => d.day === activeDay);
    blocksWithCoords(activeDayObj ? [activeDayObj] : []).forEach((b) => {
      const el = blockMarkerElement(b.title, true, focusedBlockId !== null && b.id === focusedBlockId);
      const popup = new mapboxgl.Popup({ offset: 10, closeButton: false }).setDOMContent(popupContent(b.title, b.address));
      const m = new mapboxgl.Marker({ element: el })
        .setLngLat([b.lng, b.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(m);
    });

    groupDaysByLocation(visibleDays).forEach((group) => {
      const isActive = group.days.includes(activeDay);
      const el = dayMarkerElement(group.days, isActive);

      const dayInfo = visibleDays.find((d) => group.days.includes(d.day));
      const label = dayInfo?.location || dayInfo?.title || "";

      el.addEventListener("click", () => {
        setActiveDay(group.days[0]);
        setOpenDay(group.days[0]);
      });
      const popup = new mapboxgl.Popup({ offset: 16, closeButton: false }).setDOMContent(popupContent(`Day ${group.days.join(", ")}`, label));

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([group.lng, group.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(marker);
    });
    const active = itinerary.find((d) => d.day === activeDay && !d.isDeleted);
    if (active) map.current.flyTo({ center: [active.lng, active.lat], zoom: 11, duration: 1000 });
  }, [itinerary, activeDay, focusedBlockId]);

  // 4. Resize map whenever its container is re-shown (view switch / expand)
  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded, mobileView]);

  // Add or Update a Block
  const handleSaveBlock = (data: any) => {
    if (editingBlock) {
      setItinerary(prev => prev.map(d => {
        if (d.day === editingBlock.dayId && !d.isDeleted) {
          return { ...d, blocks: d.blocks.map(b => b.id === editingBlock.block.id ? { ...b, ...data } : b) };
        }
        return d;
      }));
      setEditingBlock(null);
    } else {
      const newBlock = { id: crypto.randomUUID(), ...data };
      setItinerary(prev => prev.map(d => (d.day === activeDay && !d.isDeleted) ? { ...d, blocks: [...d.blocks, newBlock] } : d));
    }
  };

  const deleteBlock = (dayId: number, blockId: string) => {
    setItinerary(prev => prev.map(d => {
      if (d.day === dayId && !d.isDeleted) return { ...d, blocks: d.blocks.filter(b => b.id !== blockId) };
      return d;
    }));
  };

  // ── Day helpers ───────────────────────────────────────────────
  // `id` is identity. `day` is only the visible label (1..N), so it is
  // recomputed whenever the set of visible days changes.
  const renumber = (days: ItineraryDay[]): ItineraryDay[] => {
    let n = 0;
    return days.map(d => (d.isDeleted ? d : { ...d, day: ++n }));
  };

  const commit = (next: ItineraryDay[]) => {
    const renumbered = renumber(next);
    const visibleCount = renumbered.filter(d => !d.isDeleted).length;
    setItinerary(renumbered);
    setActiveDay(prev => Math.min(Math.max(1, prev), Math.max(1, visibleCount)));
    setOpenDay(prev => (prev !== null && prev > visibleCount ? null : prev));
  };

  // Must key off id: a deleted day keeps its old `day` label, which the
  // renumbering hands to a different day, so `day` is ambiguous here.
  const deleteDay = (id: string) =>
    commit(itinerary.map(d => (d.id === id ? { ...d, isDeleted: true } : d)));

  const restoreDay = (id: string) =>
    commit(itinerary.map(d => (d.id === id ? { ...d, isDeleted: false } : d)));

  const addDay = () => {
    const visible = itinerary.filter(d => !d.isDeleted);
    const nextNum = visible.length + 1;
    const lastISO = visible.length ? visible[visible.length - 1].dateISO : tripDetails.startDate;
    const newDay: ItineraryDay = {
      id: crypto.randomUUID(),
      day: nextNum,
      dateISO: addDays(lastISO, 1),
      title: "New Day",
      desc: "Add a description for this day...",
      location: "No location",
      lat: 27.7172,
      lng: 85.3240,
      elevation: "0m",
      blocks: [],
      isDeleted: false,
    };
    setItinerary(renumber([...itinerary, newDay]));
    setActiveDay(nextNum);
    setOpenDay(nextNum);
  };

  const REARRANGE_HINT_KEY = "mht_rearrange_hint_seen";

  // Phones have no hover, so the tooltip alone can't explain the button there.
  useEffect(() => {
    try {
      if (!localStorage.getItem(REARRANGE_HINT_KEY)) setShowRearrangeHint(true);
    } catch {
      /* private mode */
    }
  }, []);

  const dismissRearrangeHint = () => {
    setShowRearrangeHint(false);
    try {
      localStorage.setItem(REARRANGE_HINT_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const snapshot = makeSnapshot(itinerary, tripDetails, coverImage);
  const isDirty = snapshot !== lastSaved;

  // ── Local draft (per plan) ──────────────────────────────────────
  // Restore once on mount. Runs in an effect, never during render, so the
  // server HTML and the first client render agree.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    // A draft row may already exist for this scope from an earlier visit
    try {
      localStorage.removeItem("mht_edit_draft_new"); // legacy shared key
    } catch {
      /* ignore */
    }

    if (draftPlanIdKey && initialPlan.id === "new") {
      try {
        const existingId = localStorage.getItem(draftPlanIdKey);
        if (existingId) setPlanId(existingId);
      } catch {
        /* ignore */
      }
    }

    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw);
        const valid =
          Array.isArray(draft?.days) &&
          draft.days.length > 0 &&
          draft.days.every((d: any) => d?.id && d?.dateISO && Array.isArray(d?.blocks));

        if (!valid) {
          localStorage.removeItem(draftKey);
        } else if (JSON.stringify(draft.days) !== JSON.stringify(initialPlan.days)) {
          setItinerary(draft.days);
          if (draft.trip) setTripDetails(draft.trip);
          setDraftRestored(true);
        }
      }
    } catch {
      localStorage.removeItem(draftKey);
    } finally {
      setReady(true);
    }
  }, [draftKey, initialPlan.days]);

  // Persist only once the draft has been resolved, and only while dirty.
  useEffect(() => {
    if (!ready) return;
    if (!isDirty) {
      localStorage.removeItem(draftKey);
      return;
    }
    localStorage.setItem(draftKey, JSON.stringify({ days: itinerary, trip: tripDetails }));
  }, [ready, isDirty, draftKey, itinerary, tripDetails]);

  // Warn before closing with unsaved work
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const discardDraft = () => {
    localStorage.removeItem(draftKey);
    setItinerary(initialPlan.days);
    setTripDetails({
      title: initialPlan.title,
      destination: initialPlan.destination,
      startDate: initialPlan.startDateISO,
      endDate: initialPlan.endDateISO,
      description: initialPlan.description,
    });
    setCoverImage(initialPlan.coverImage);
    setDraftRestored(false);
    setToast({ kind: "ok", text: "Draft discarded" });
  };

  /**
   * Reordering is a re-sequence: labels become 1..N and every date is
   * re-derived from the trip's start date, so the calendar can never end up
   * out of order. Nothing is written to the DB until Save.
   */
  const applyReorder = (ordered: ItineraryDay[]) => {
    const renumbered = ordered.map((d, i) => ({
      ...d,
      day: i + 1,
      dateISO: addDays(tripDetails.startDate, i),
    }));
    const hidden = itinerary.filter((d) => d.isDeleted);

    setItinerary([...renumbered, ...hidden]);
    setActiveDay(1);
    setOpenDay(1);
    setIsReorderOpen(false);
    setToast({ kind: "ok", text: "Day order updated" });
  };

  /**
   * Touching an unsaved copy turns it into a draft, so nothing is lost when the
   * user walks away — but merely opening it writes nothing at all.
   */
  useEffect(() => {
    if (!isNewPlan || !ready || !isDirty || draftCreatedRef.current) return;

    const timer = setTimeout(async () => {
      draftCreatedRef.current = true;
      try {
        const days = serializeItinerary(itinerary);
        const res = await fetch("/api/plans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trekPoiId: initialPlan.sourceTrekPoiId,
            title: tripDetails.title,
            destination: tripDetails.destination,
            coverImage,
            itinerary: days,
            status: "draft",
          }),
        });
        const data = await res.json().catch(() => ({} as any));
        if (data?.plan?.id) {
          setPlanId(data.plan.id);
          if (draftPlanIdKey) localStorage.setItem(draftPlanIdKey, data.plan.id);
          setToast({ kind: "ok", text: "Draft saved — keep editing or press Save Changes" });
        }
      } catch {
        draftCreatedRef.current = false;
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [isNewPlan, ready, isDirty, itinerary, tripDetails, coverImage, initialPlan.sourceTrekPoiId]);

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/plans/${planId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Delete failed (${res.status})`);
      }
      router.push("/Profile/plans");
    } catch (e: any) {
      setDeleteError(e?.message || "Could not delete this plan");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const days = serializeItinerary(itinerary);

      // A brand-new copy has no row yet — create it as a saved plan
      const res = isNewPlan
        ? await fetch("/api/plans", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              trekPoiId: initialPlan.sourceTrekPoiId,
              title: tripDetails.title,
              destination: tripDetails.destination,
              coverImage,
              itinerary: days,
              status: "saved",
            }),
          })
        : await fetch(`/api/plans/${planId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: tripDetails.title,
              destination: tripDetails.destination,
              description: tripDetails.description,
              startDateISO: tripDetails.startDate,
              coverImage,
              itinerary: days,
              status: "saved",
            }),
          });

      if (!res.ok) {
        if (res.status === 404 && !isNewPlan) {
          // The remembered draft was deleted elsewhere — start a fresh plan
          try {
            if (draftPlanIdKey) localStorage.removeItem(draftPlanIdKey);
          } catch {
            /* ignore */
          }
          setPlanId("new");
          throw new Error("That draft no longer exists — press Save again to create a new plan.");
        }
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Save failed (${res.status})`);
      }

      const payload = await res.json().catch(() => ({} as any));
      if (isNewPlan && payload?.plan?.id) setPlanId(payload.plan.id);

      // Mirror what the server persisted so the dirty check settles
      const saved = renumber(days);
      setItinerary(saved);
      setLastSaved(makeSnapshot(saved, tripDetails, coverImage));
      localStorage.removeItem(draftKey);
      setDraftRestored(false);
      setToast({ kind: "ok", text: "Itinerary saved to your plans" });
    } catch (err: any) {
      // Keep the draft: a failed save must never lose work
      setToast({ kind: "error", text: err?.message || "Could not save" });
    } finally {
      setIsSaving(false);
    }
  };

  // Shell classes for the map pane (desktop split / mobile view / expanded)
  const mapWrapperClass = mapExpanded
    ? "fixed top-16 inset-x-0 bottom-0 z-40 bg-white"
    : mobileView === "map"
      ? "block w-full h-[calc(100dvh-9rem)]"
      : "hidden lg:block lg:w-[46%] lg:sticky lg:top-20 lg:h-[calc(100dvh-7rem)]";

  // The header range is a consequence of the itinerary length, never a stored string.
  // 5 days -> "Nov 9 → Nov 13", 14 days -> "Nov 9 → Nov 22".
  const shownDays = itinerary.filter(d => !d.isDeleted);
  const firstDayISO = shownDays.length ? shownDays[0].dateISO : tripDetails.startDate;
  const lastDayISO = shownDays.length ? shownDays[shownDays.length - 1].dateISO : tripDetails.startDate;
  const headerRange = shownDays.length
    ? `${formatDayDate(firstDayISO)} → ${formatDayDate(lastDayISO)}`
    : "No days yet";

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-slate-50">

      {/* ── STICKY HEADER ── */}

      <main className="mx-auto max-w-[1260px] px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-6">
        <div className="flex flex-col lg:flex-row lg:gap-6 lg:items-start">

          {/* ── SECTION 1: trip + days ── */}
          <div className={`w-full lg:w-[54%] min-w-0 ${mobileView === "map" ? "hidden lg:block" : "block"}`}>

            {draftRestored && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <span className="text-[11px] font-semibold text-amber-900">
                  Unsaved changes were restored.
                </span>
                <button onClick={discardDraft}
                  className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100 transition">
                  Discard
                </button>
              </div>
            )}

            <Link href="/Profile/plans"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-900 mb-2 transition">
              <ArrowLeft className="w-3.5 h-3.5" /> My trips
            </Link>

            {/* Header: cover + title + settings */}
            <div className="flex items-start gap-3">
              <button
                onClick={() => setIsCoverPickerOpen(true)}
                aria-label="Change trip cover"
                className="relative shrink-0 overflow-hidden rounded-2xl ring-1 ring-slate-200 group"
              >
                <PlanCover
                  src={coverImage}
                  alt={tripDetails.title}
                  className="w-32 h-32 sm:w-44 sm:h-48"
                  rounded="rounded-2xl"
                />
                <span className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-slate-900/70 via-transparent to-transparent pb-1.5 opacity-0 group-hover:opacity-100 transition">
                  <span className="text-[10px] font-bold text-white flex items-center gap-1">
                    <ImageIcon className="w-3 h-3" /> Change
                  </span>
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <h1 className="min-w-0 flex-1 pr-1 text-base sm:text-xl font-bold text-slate-700 leading-tight truncate">
                    {tripDetails.title}
                  </h1>

                  {/* Settings — top right of section 1 */}
                  <div className="relative shrink-0 -mt-1 -mr-1">
                    <button onClick={() => setIsMenuOpen((v) => !v)} aria-label="Trip settings"
                      className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-full transition">
                      <Settings className="w-5 h-5" />
                    </button>

                    {isMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} />
                        <div className="absolute right-0 top-full mt-1 z-50 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                          <button
                            onClick={() => { setIsMenuOpen(false); setIsModalOpen(true); }}
                            className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Trip details
                          </button>
                          <button
                            onClick={() => { setIsMenuOpen(false); setIsCoverPickerOpen(true); }}
                            className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 border-t border-slate-100"
                          >
                            Change cover
                          </button>
                          {planId !== "new" && (
                            <button
                              onClick={() => { setIsMenuOpen(false); setIsDeleteOpen(true); }}
                              className="w-full px-3 py-2.5 text-left text-xs font-bold text-red-600 hover:bg-red-50 border-t border-slate-100"
                            >
                              Delete plan
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-semibold text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {headerRange}
                  </span>
                  <span className="flex items-center gap-1 min-w-0">
                    <MapPinned className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{tripDetails.destination || "No destination"}</span>
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <button onClick={handleSave} disabled={isSaving}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-[11px] font-bold rounded-md transition">
                    <Save className="w-3 h-3" />
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {itinerary.filter((d) => !d.isDeleted).length} days
                  </span>
                </div>
              </div>
            </div>

            {/* Day chips + reorder */}
            <div className="mt-3 flex items-center gap-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0">
              {itinerary.filter(d => !d.isDeleted).map((day) => (
                <button
                  key={day.id}
                  onClick={() => {
                    setActiveDay(day.day);
                    setOpenDay(day.day);
                    setTimeout(() => document.getElementById(`day-card-${day.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition border ${activeDay === day.day ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
                >
                  {formatDayDate(day.dateISO)}
                </button>
              ))}
              </div>

              <div className="relative shrink-0 group">
                <button
                  onClick={() => setIsReorderOpen(true)}
                  aria-label="Rearrange days"
                  aria-describedby="rearrange-tip"
                  title="Drag to reorder days — or use the arrows"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:border-sky-400 hover:text-sky-600 hover:bg-sky-50 transition"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                  Rearrange
                </button>

                {/* Styled tooltip: instant-ish, works on hover and keyboard focus */}
                <span
                  id="rearrange-tip"
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  Drag a day to reorder it
                  <span className="absolute top-full right-4 h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-slate-900" />
                </span>
              </div>
            </div>

            {showRearrangeHint && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-sky-100 bg-sky-50 px-2.5 py-1.5">
                <GripVertical className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <p className="text-[11px] font-semibold text-sky-900">
                  Tap <span className="font-black">Rearrange</span> to drag days into a new order.
                </p>
                <button
                  onClick={dismissRearrangeHint}
                  aria-label="Dismiss hint"
                  className="ml-auto p-0.5 text-sky-500 hover:text-sky-700 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="mt-2 space-y-3 relative">
              {itinerary.map((day) => {
                const isOpen = openDay === day.day;
                const isActive = activeDay === day.day;

                return (
                  <div key={day.id} id={`day-card-${day.id}`} className="relative scroll-mt-32 animate-in fade-in duration-300">
                    <div className={`bg-white border rounded-2xl overflow-hidden transition-all ${day.isDeleted
                      ? "opacity-50 grayscale bg-slate-50 border-slate-300"
                      : isActive ? "border-sky-500 shadow-md ring-2 ring-sky-500/10" : "border-slate-300 shadow-sm"
                      }`}>

                      {/* Header */}
                      <div className="flex items-center justify-between gap-2 p-3 sm:p-4 bg-white rounded-t-2xl border-b border-slate-100">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={(e) => { e.stopPropagation(); setPhotoTarget({ kind: "day", dayId: day.day }); }}
                            aria-label={`Change photo for day ${day.day}`}
                            className="shrink-0 cursor-pointer"
                          >
                            <DayThumb
                              lat={day.lat}
                              lng={day.lng}
                              image={day.image}
                              onAdd={() => setPhotoTarget({ kind: "day", dayId: day.day })}
                              fallback={imageForDay({ title: tripDetails.title, lat: day.lat, lng: day.lng }, day.id)}
                              alt={day.title}
                              className="w-11 h-11 hidden sm:block"
                              rounded="rounded-lg"
                            />
                          </div>
                          <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-sm z-10 ${isActive && !day.isDeleted ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                            {day.day}
                          </div>

                          <div className={`cursor-pointer group min-w-0 ${day.isDeleted ? "pointer-events-none" : ""}`}
                            onClick={() => { setSelectedDay(day); setIsDayModalOpen(true); }}>
                            <h3 className="text-sm font-bold text-slate-900 truncate group-hover:underline decoration-slate-400 underline-offset-4 decoration-2">
                              {day.title}
                            </h3>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-0.5 group-hover:text-slate-700 transition-colors min-w-0">
                              <MapPinned className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                              <span className="truncate">{day.location || "No location"}</span>
                              <span className="shrink-0">•</span>
                              <span className="shrink-0">{formatDayDate(day.dateISO)}</span>
                              <span className="shrink-0">•</span>
                              <span className="shrink-0">{day.elevation}</span>
                            </div>
                          </div>
                        </div>

                        {/* Right Side Controls */}
                        <div className="flex items-center gap-2 shrink-0">
                          {day.isDeleted ? (
                            // RESTORE BUTTON (Only shows when deleted)
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                restoreDay(day.id);
                              }}
                              className="px-3 py-1.5 bg-sky-50 text-sky-700 text-xs font-bold rounded-lg hover:bg-sky-100 transition flex items-center gap-1"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Restore
                            </button>
                          ) : (
                            // NORMAL ACCORDION TOGGLE
                            <button
                              onClick={() => { setActiveDay(day.day); setOpenDay(isOpen ? null : day.day); }}
                              aria-label={isOpen ? "Collapse day" : "Expand day"}
                              className="p-2 text-slate-400 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
                            >
                              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Content */}
                      {isOpen && !day.isDeleted && (
                        <div className="px-3 sm:px-4 pb-4 pt-0 bg-white relative rounded-b-2xl pl-11 sm:pl-12">

                          {/* description sits at the top level, aligned with the day header */}
                          <p className="text-sm text-slate-600 mt-3 mb-4 pl-0">{day.desc}</p>

                          {day.blocks.length > 0 && (
                            /* rail starts at the first detail, not above it */
                            <div className="relative ml-4 pl-6 space-y-3 mb-4">
                              <span className="absolute left-0 top-4 bottom-4 w-px bg-slate-200" aria-hidden />
                              {day.blocks.map((block) => {
                                // A card is reserved for an actual place/POI
                                const isPoi = block.type === "place";

                                return (
                                  <div
                                    key={block.id}
                                    onClick={() => {
                                      setFocusedBlockId(block.id);
                                      if (typeof block.lat === "number" && typeof block.lng === "number" && map.current) {
                                        map.current.flyTo({ center: [block.lng, block.lat], zoom: 15, duration: 900 });
                                      } else {
                                        setToast({ kind: "error", text: "This stop has no coordinates yet" });
                                      }
                                    }}
                                    className={`relative flex items-start gap-2 group cursor-pointer transition ${
                                      isPoi ? "mb-2" : "mb-0.5"
                                    } ${focusedBlockId === block.id ? "rounded-xl bg-emerald-50 ring-1 ring-emerald-200" : ""}`}
                                  >
                                    {/* branch from the rail into this detail */}
                                    <span className="absolute -left-6 top-1/2 -translate-y-1/2 h-px w-6 bg-slate-200" aria-hidden />
                                    <div className="w-7 h-7 shrink-0 rounded-full bg-sky-100 text-sky-700 ring-1 ring-sky-200/70 flex items-center justify-center z-10">
                                      {blockRowIcon(block)}
                                    </div>

                                    {isPoi ? (
                                      /* POI: square tile, photo on top, name below */
                                      <div className="relative w-[148px] h-[148px] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm transition flex flex-col">
                                        <div
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setPhotoTarget({ kind: "block", dayId: day.day, block });
                                          }}
                                          aria-label={`Change photo for ${block.title}`}
                                          className="shrink-0 cursor-pointer"
                                        >
                                          <DayThumb
                                            lat={block.lat}
                                            lng={block.lng}
                                            image={block.image}
                                            fallback={imageForDay({ title: tripDetails.title, lat: block.lat, lng: block.lng }, block.id)}
                                            alt={block.title}
                                            className="w-full h-[90px]"
                                            rounded="rounded-none"
                                            onAdd={() => setPhotoTarget({ kind: "block", dayId: day.day, block })}
                                          />
                                        </div>

                                        <div className="min-w-0 flex-1 px-2 py-1.5">
                                          <h4 className="text-[11px] font-bold text-slate-900 line-clamp-2 leading-snug">{block.title}</h4>
                                          {block.address && <p className="text-[10px] text-slate-500 truncate">{block.address}</p>}
                                        </div>

                                        <div className="absolute top-1 right-1 flex items-center gap-0.5 rounded-lg bg-white/90 backdrop-blur p-0.5 shadow-sm md:opacity-0 md:group-hover:opacity-100 transition">
                                          <button onClick={(e) => { e.stopPropagation(); setEditingBlock({ dayId: day.day, block }); setBlockModalType(block.type); }}
                                            aria-label="Edit detail"
                                            className="p-2 text-slate-400 hover:text-sky-600 rounded-md hover:bg-sky-50">
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button onClick={(e) => { e.stopPropagation(); setPendingBlockDelete({ dayId: day.day, block }); }}
                                            aria-label="Delete detail"
                                            className="p-2 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50">
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      /* transport / note: just a line of text */
                                      <div className="flex-1 min-w-0 flex items-center gap-2 py-1.5">
                                        <p className="text-[11px] font-semibold text-slate-600 truncate">
                                          {block.type === "transport"
                                            ? `${block.time ? `${block.time} · ` : ""}${block.from ?? ""} → ${block.to ?? ""}${block.title ? ` · ${block.title}` : ""}`
                                            : block.type === "note"
                                              ? `${block.title}${block.desc ? ` — ${block.desc}` : ""}`
                                              : `${block.title}${block.address ? ` · ${block.address}` : ""}`}
                                        </p>
                                        <div className="ml-auto flex items-center gap-1 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition">
                                          <button onClick={(e) => { e.stopPropagation(); setEditingBlock({ dayId: day.day, block }); setBlockModalType(block.type); }}
                                            aria-label="Edit detail"
                                            className="p-1.5 text-slate-400 hover:text-sky-600 rounded-md hover:bg-sky-50">
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button onClick={(e) => { e.stopPropagation(); setPendingBlockDelete({ dayId: day.day, block }); }}
                                            aria-label="Delete detail"
                                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50">
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="pl-10">
                            <AddBlockMenu
                              onSelect={(type) => {
                                setBlockModalType(type);
                                setActiveDay(day.day);
                              }}
                            />
                          </div>
                        </div>
                      )}

                    </div>
                  </div>
                );
              })}

              {/* Empty state: every day deleted */}
              {itinerary.every(d => d.isDeleted) && (
                <div className="text-center py-12 px-4 bg-white border border-dashed border-slate-300 rounded-2xl">
                  <p className="text-sm font-bold text-slate-700">No days left</p>
                  <p className="text-xs text-slate-500 mt-1 mb-4">Restore a deleted day or add a new one.</p>
                </div>
              )}

              {/* Add Day Button */}
              <div className="pt-2 flex justify-center">
                <button
                  onClick={addDay}
                  className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-dashed border-slate-300 rounded-2xl text-sm font-bold text-slate-600 hover:border-sky-500 hover:text-sky-600 hover:bg-sky-50 transition w-full justify-center"
                >
                  <Plus className="w-4 h-4" /> Add Day
                </button>
              </div>

            </div>
          </div>

          {/* ── RIGHT COLUMN: MAP (always mounted, shown/hidden by shell) ── */}
          <div className={mapWrapperClass}>
            <div className={`relative overflow-hidden h-full w-full border-slate-200 shadow-sm bg-white ${mapExpanded ? "rounded-none" : "rounded-3xl border"
              }`}>
              <div ref={mapContainer} className="w-full h-full" />

              <button onClick={() => setMapExpanded(!mapExpanded)}
                aria-label={mapExpanded ? "Collapse map" : "Expand map"}
                className="hidden sm:flex items-center justify-center absolute top-3 left-3 sm:top-4 sm:left-4 z-50 bg-white p-2.5 rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition">
                {mapExpanded ? <X className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>

              {/* Expanded map: quick day switcher along the bottom */}
              {mapExpanded && (
                <div className="absolute bottom-4 left-0 right-0 z-50 overflow-x-auto no-scrollbar flex items-center gap-2 px-4 pb-2">
                  {itinerary.filter(d => !d.isDeleted).map((day) => (
                    <button
                      key={day.id}
                      onClick={() => setActiveDay(day.day)}
                      className={`cursor-pointer shrink-0 w-[240px] p-3 rounded-xl shadow-lg border text-left transition-all ${activeDay === day.day ? "bg-sky-50 border-sky-500" : "bg-white border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-500"}`}>Day {day.day}</span>
                        <span className="text-[10px] font-bold text-slate-400">{day.elevation}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 line-clamp-1">{day.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* ── MOBILE: floating Itinerary / Map switch ── */}
      {!mapExpanded && (
        <button
          onClick={() => setMobileView(mobileView === "map" ? "itinerary" : "map")}
          className="lg:hidden fixed bottom-5 right-4 z-30 flex items-center gap-2 px-4 py-3 rounded-full bg-slate-900 text-white text-sm font-bold shadow-xl active:scale-95 transition"
        >
          {mobileView === "map" ? <><List className="w-4 h-4" /> Itinerary</> : <><MapIcon className="w-4 h-4" /> Map</>}
        </button>
      )}

      <PhotoEditor
        isOpen={!!photoTarget}
        title={
          photoTarget?.kind === "block"
            ? photoTarget.block.title
            : itinerary.find((d) => d.day === (photoTarget as any)?.dayId)?.title ?? "Day"
        }
        current={
        photoTarget?.kind === "block"
          ? photoTarget.block.image
          : photoTarget?.kind === "day"
            ? itinerary.find((d) => d.day === photoTarget.dayId)?.image
            : undefined
      }
        onClose={() => setPhotoTarget(null)}
        onSave={(url) => {
          if (!photoTarget) return;
          if (photoTarget.kind === "day") {
            setItinerary((prev) =>
              prev.map((d) => (d.day === photoTarget.dayId ? { ...d, image: url ?? undefined } : d))
            );
          } else if (photoTarget.kind === "block") {
            setItinerary((prev) =>
              prev.map((d) =>
                d.day === photoTarget.dayId
                  ? { ...d, blocks: d.blocks.map((b) => (b.id === photoTarget.block.id ? { ...b, image: url ?? undefined } : b)) }
                  : d
              )
            );
          }
        }}
      />

      <ConfirmDelete
        isOpen={!!pendingBlockDelete}
        title={pendingBlockDelete ? `Delete "${pendingBlockDelete.block.title}"?` : "Delete this stop?"}
        description="This stop will be removed from the day. You can add it again from Add Detail."
        onCancel={() => setPendingBlockDelete(null)}
        onConfirm={() => {
          if (pendingBlockDelete) {
            deleteBlock(pendingBlockDelete.dayId, pendingBlockDelete.block.id);
            if (focusedBlockId === pendingBlockDelete.block.id) setFocusedBlockId(null);
            setPendingBlockDelete(null);
          }
        }}
      />

      <ConfirmDelete
        isOpen={isDeleteOpen}
        isBusy={isDeleting}
        title={`Delete "${tripDetails.title}"?`}
        description={deleteError ?? "This itinerary will be permanently deleted and can't be recovered. The trek itself stays on the site — you can personalize it again anytime."}
        onCancel={() => {
          if (!isDeleting) {
            setIsDeleteOpen(false);
            setDeleteError(null);
          }
        }}
        onConfirm={handleDelete}
      />

      <ReorderDays
        isOpen={isReorderOpen}
        days={itinerary.filter((d) => !d.isDeleted)}
        onClose={() => setIsReorderOpen(false)}
        onConfirm={applyReorder}
      />

      <CoverPicker
        isOpen={isCoverPickerOpen}
        current={coverImage}
        onClose={() => setIsCoverPickerOpen(false)}
        onSelect={(src) => setCoverImage(src)}
      />

      <EditTripModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={{ ...tripDetails, endDate: lastDayISO }}
        onSave={(data) => {
          // 1. Update trip details
          setTripDetails({
            title: data.title,
            destination: data.destination,
            startDate: data.startDate,
            endDate: data.endDate,
            description: data.description,
          });

          // 2. Calculate total days
          const start = new Date(data.startDate);
          const end = new Date(data.endDate);
          const diffTime = Math.abs(end.getTime() - start.getTime());
          const totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

          // 3. Rebuild from the visible days only, re-dating them off the new start.
          //    New trip dates are an explicit reschedule, so deleted days are dropped here.
          setItinerary(prev => {
            const visible = prev.filter(d => !d.isDeleted);
            const rebuilt: ItineraryDay[] = [];

            for (let i = 0; i < totalDays; i++) {
              const existing = visible[i];
              rebuilt.push(
                existing
                  ? { ...existing, day: i + 1, dateISO: addDays(data.startDate, i) }
                  : {
                      id: crypto.randomUUID(),
                      day: i + 1,
                      dateISO: addDays(data.startDate, i),
                      title: "New Day",
                      desc: "Add a description...",
                      location: "No location",
                      lat: 27.7172,
                      lng: 85.3240,
                      elevation: "0m",
                      blocks: [],
                      isDeleted: false,
                    }
              );
            }
            return rebuilt;
          });
        }}
      />

      <AddBlockModal
        isOpen={blockModalType !== null}
        onClose={() => { setBlockModalType(null); setEditingBlock(null); }}
        type={blockModalType || "note"}
        initialData={editingBlock?.block}
        onSave={handleSaveBlock}
      />

      <EditDayModal
        isOpen={isDayModalOpen}
        onClose={() => setIsDayModalOpen(false)}
        initialData={selectedDay}
        onSave={(data) => {
          if (selectedDay) {
            setItinerary(prev => prev.map(d =>
              d.day === selectedDay.day ? {
                ...d,
                title: data.title,
                dateISO: data.dateISO,
                elevation: data.elevation,
                desc: data.desc,
                location: data.location,
                lat: data.lat ?? d.lat,
                lng: data.lng ?? d.lng
              } : d
            ));
          }
        }}

        onDelete={() => {
          if (selectedDay) deleteDay(selectedDay.id);
        }}

      />

      {toast && (
        <div
          className={`fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-xl text-sm font-bold shadow-lg ${toast.kind === "ok" ? "bg-slate-900 text-white" : "bg-red-600 text-white"}`}
        >
          {toast.text}
        </div>
      )}

    </div>
  );
}