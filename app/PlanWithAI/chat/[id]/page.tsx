"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import ChatsDrawer from "@/app/components/ai/ChatsDrawer";
import { imageForDay } from "@/lib/planCover";
import PlanCover from "@/app/components/plans/PlanCover";
import DayThumb from "@/app/components/plans/DayThumb";
import { mapboxThumb } from "@/lib/stopImage";
import {
  groupDaysByLocation,
  dayMarkerElement,
  blockMarkerElement,
  popupContent,
} from "@/app/components/plans/dayMarkers";
import { Bed, Utensils, Plane, MapPin, StickyNote, Bus, Car, Bike, Route, Image as ImageIcon } from "lucide-react";

/** Transport legs carry a mode — show the vehicle, not a generic plane. */
function transportIcon(mode?: string) {
  if (mode === "plane") return <Plane className="w-3 h-3" />;
  if (mode === "bus") return <Bus className="w-3 h-3" />;
  if (mode === "car") return <Car className="w-3 h-3" />;
  if (mode === "bike") return <Bike className="w-3 h-3" />;
  return <Route className="w-3 h-3" />;
}

/** Stop photo: stored photo, then a live map thumbnail, then a neutral placeholder. */
function StopThumb({ block, fallback, className }: { block: any; fallback: string; className?: string }) {
  const candidates = [
    typeof block?.image === "string" && (/^https?:\/\//.test(block.image) || block.image.startsWith("/"))
      ? block.image
      : null,
    typeof block?.lat === "number" && typeof block?.lng === "number" ? mapboxThumb(block.lat, block.lng) : null,
  ].filter(Boolean) as string[];

  const [idx, setIdx] = useState(0);

  if (candidates.length === 0 || idx >= candidates.length) {
    return (
      <div className={`flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 text-slate-300 shrink-0 ${className ?? ""}`}>
        <ImageIcon className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={candidates[idx]}
      alt={block?.title ?? ""}
      loading="lazy"
      onError={() => setIdx((i) => i + 1)}
      className={className}
    />
  );
}

/** Small icon per block type, same language as the editor and view pages. */
function blockIcon(type: string) {
  if (type === "stay") return <Bed className="w-3.5 h-3.5" />;
  if (type === "food") return <Utensils className="w-3.5 h-3.5" />;
  if (type === "transport") return <Plane className="w-3.5 h-3.5" />;
  if (type === "place") return <MapPin className="w-3.5 h-3.5" />;
  return <StickyNote className="w-3.5 h-3.5" />;
}
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  Mountain, Sparkles, Send, User, Maximize2, Minimize2, X, Loader2, Menu, ChevronDown, Plus, CheckCircle2, Calendar, Users,
  Compass, Lightbulb, Save, Map as MapIcon, MessageSquare, ChevronLeft
} from "lucide-react";

type Message = {
  role: "user" | "ai";
  content: string;
  quickReplies?: string[];
  /** set when the send failed, so we can offer Retry */
  failed?: boolean;
};

type DayPlan = {
  id?: string;
  day: number;
  title: string;
  desc: string;
  alt?: string;
  time?: string;
  location?: string;
  elevation?: string;
  lat: number;
  lng: number;
  blocks?: {
    id?: string;
    type: string;
    title: string;
    address?: string;
    desc?: string;
    image?: string;
    mode?: string;
    from?: string;
    to?: string;
    time?: string;
    lat?: number;
    lng?: number;
  }[];
};

const LOADING_MESSAGES = [
  "Digging into the details...",
  "Mapping out the best routes...",
  "Checking permit requirements...",
  "Finding hidden gems...",
  "Calculating altitudes and distances...",
  "Building your custom itinerary..."
];

/** Keep whole turns: never start the payload with an assistant message. */
function trimToUserTurns(msgs: Message[], maxTurns = 6): Message[] {
  const userIdx: number[] = [];
  msgs.forEach((m, i) => {
    if (m.role === "user") userIdx.push(i);
  });
  if (userIdx.length <= maxTurns) return msgs;
  return msgs.slice(userIdx[userIdx.length - maxTurns]);
}

const THINKING_STAGES = [
  "Reading your request",
  "Checking permits and altitude",
  "Designing the days",
  "Plotting stops on the map",
];

function ChatContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const chatId = params.id as string;

  const [pageTitle, setPageTitle] = useState("Your Custom Itinerary");

  const initialView = searchParams.get("view") === "chat" ? "chat" : "itinerary";
  const [mobileView, setMobileView] = useState<"itinerary" | "map" | "chat">(initialView as any);

  const [messages, setMessages] = useState<Message[]>([]);
  const [itinerary, setItinerary] = useState<DayPlan[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState(LOADING_MESSAGES[0]);
  const [activeDay, setActiveDay] = useState<number | "all">("all");
  const [mapExpanded, setMapExpanded] = useState(false);

  const hasInitialized = useRef(false);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [saving, setSaving] = useState(false); //When the user decides to save the plan
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [thinkingIndex, setThinkingIndex] = useState(0);
  const [otherTab, setOtherTab] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const userCancelled = useRef(false);
  const [context, setContext] = useState<{
    startDate?: string;
    endDate?: string;
    adults?: number;
    children?: number;
  }>({});
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);


  // 1. Initial Load — the database wins when it is newer than the local cache
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Dates/travellers captured on the planner page (may be replaced by the DB copy)
    try {
      const rawCtx = localStorage.getItem(`mht_chat_ctx_${chatId}`);
      if (rawCtx) setContext(JSON.parse(rawCtx));
    } catch {
      /* ignore */
    }

    const initialPrompt = localStorage.getItem(`mht_prompt_${chatId}`);
    if (initialPrompt) setPageTitle(initialPrompt.charAt(0).toUpperCase() + initialPrompt.slice(1));

    let local: any = null;
    try {
      const raw = localStorage.getItem(`mht_chat_${chatId}`);
      if (raw) local = JSON.parse(raw);
    } catch {
      /* ignore */
    }

    const restoreLocal = () => {
      if (local?.messages?.length) {
        setMessages(local.messages);
        setItinerary(local.itinerary || []);
        setIsReady(!!local.isReady);
        return true;
      }
      return false;
    };

    fetch(`/api/chats/${chatId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const chat = d?.chat;

        if (chat?.context) setContext(chat.context);

        const dbMessages = Array.isArray(chat?.messages) ? chat.messages : [];
        const dbTime = chat?.updatedAt ? Date.parse(chat.updatedAt) : 0;
        const localTime = local?.savedAt ?? 0;

        if (dbMessages.length > 0 && dbTime >= localTime) {
          setMessages(
            dbMessages.map((m: any) => ({
              role: m.role === "assistant" ? "ai" : m.role,
              content: m.content,
            }))
          );
          if (Array.isArray(chat?.itinerary) && chat.itinerary.length > 0) {
            setItinerary(chat.itinerary);
            setIsReady(true);
          }
          return;
        }

        if (restoreLocal()) return;
        if (initialPrompt) handleSend(initialPrompt);
        else router.push("/PlanWithAI");
      })
      .catch(() => {
        if (restoreLocal()) return;
        if (initialPrompt) handleSend(initialPrompt);
        else router.push("/PlanWithAI");
      });
  }, [chatId, router]);

  // 2. Save Draft
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(
        `mht_chat_${chatId}`,
        JSON.stringify({ messages, itinerary, isReady, savedAt: Date.now() })
      );
    }
  }, [messages, itinerary, isReady, chatId]);

  // 3. Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, mobileView]);

  // Multi-tab: warn instead of silently overwriting the transcript
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(`mht-chat-${chatId}`);
    channel.postMessage("ping");
    const onMessage = () => setOtherTab(true);
    channel.addEventListener("message", onMessage);
    return () => {
      channel.removeEventListener("message", onMessage);
      channel.close();
    };
  }, [chatId]);

  // Thinking stages advance on a timer — purely cosmetic, zero extra requests
  useEffect(() => {
    if (!loading) {
      setThinkingIndex(0);
      return;
    }
    const id = setInterval(() => setThinkingIndex((i) => Math.min(i + 1, THINKING_STAGES.length - 1)), 1400);
    return () => clearInterval(id);
  }, [loading]);

  const cancelRequest = () => {
    userCancelled.current = true;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setMessages((prev) => [...prev, { role: "ai", content: "Stopped. Ask again whenever you're ready." }]);
  };

  // 4. Loading Text Interval
  useEffect(() => {
    if (!loading) {
      setLoadingText(LOADING_MESSAGES[0]);
      return;
    }
    let index = 0;
    const interval = setInterval(() => {
      index = (index + 1) % LOADING_MESSAGES.length;
      setLoadingText(LOADING_MESSAGES[index]);
    }, 2000);
    return () => clearInterval(interval);
  }, [loading]);

  // 5. API Call
  async function handleSend(text: string, opts?: { retry?: boolean }) {
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: "user", content: text };
    // A retry must not duplicate the user's message
    const newHistory = opts?.retry ? messages.filter((m) => !m.failed) : [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    setLoading(true);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      abortRef.current = new AbortController();
      const timeoutId = setTimeout(() => abortRef.current?.abort(), 50_000);
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        signal: abortRef.current.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId,
          context,
          // keep the payload bounded on long conversations
          messages: trimToUserTurns(newHistory).map(m => ({ role: m.role, content: m.content })),
        }),
      });
            if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/PlanWithAI/chat/${chatId}`)}`);
        return;
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.error || `Planner error (${res.status})`);
      }

const data = await res.json();

      const aiMsg: Message = {
        role: "ai",
        content: data.chat_reply || "Sorry, I didn't catch that.",
        quickReplies: data.quickReplies || []
      };

      setMessages(prev => [...prev, aiMsg]);

      if (typeof data.coverImage === "string" && data.coverImage) setCoverImage(data.coverImage);

      if (typeof data.destination === "string" && data.destination.trim()) {
        setDestination(data.destination.trim());
      }

      if (data.isReadyForItinerary && data.itinerary?.length > 0) {
        setIsReady(true);
        setItinerary(data.itinerary);
        if (window.innerWidth < 1024) setMobileView("map");
      }
    } catch (err: any) {
      if (err?.name === "AbortError" && userCancelled.current) return; // user pressed Cancel
      if (err?.name === "AbortError") {
        setMessages((prev) => [
          ...prev,
          { role: "ai", content: "That took too long, so I stopped. Retry when you're ready.", failed: true },
        ]);
        return;
      }
      setMessages(prev => [
        ...prev,
        { role: "ai", content: err?.message || "Couldn't reach the planner. Please retry.", failed: true },
      ]);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  // 6. Map Init
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    if (map.current || !mapContainer.current || !isReady) return;
    try {
      mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: "mapbox://styles/mapbox/outdoors-v12",
        center: [84.1240, 28.3949],
        zoom: 7,
        attributionControl: false,
      });
    } catch (e) {
      // No WebGL / bad token: degrade to a message, never a white screen
      console.error("Map failed to initialise:", e);
      setMapFailed(true);
    }
  }, [isReady]);

  // 7. Map Pins, stop dots and the day's route line
  useEffect(() => {
    if (!map.current || itinerary.length === 0) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = new mapboxgl.LngLatBounds();

    // Day pins (grouped, numbered)
    groupDaysByLocation(itinerary).forEach((group) => {
      const isActive = activeDay !== "all" && group.days.includes(activeDay as number);
      const el = dayMarkerElement(group.days, isActive);
      el.addEventListener("click", () => setActiveDay(group.days[0]));
      const info = itinerary.find((d) => group.days.includes(d.day));
      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([group.lng, group.lat])
        .setPopup(new mapboxgl.Popup({ offset: 16, closeButton: false }).setDOMContent(
          popupContent(`Day ${group.days.join(", ")}`, info?.location || info?.title || "")
        ))
        .addTo(map.current!);
      markersRef.current.push(marker);
      bounds.extend([group.lng, group.lat]);
    });

    // Stops of the visible day(s) as numbered dots
    const visibleDays = activeDay === "all" ? itinerary : itinerary.filter((d) => d.day === activeDay);
    const routeCoords: [number, number][] = [];

    visibleDays.forEach((day) => {
      let stopNo = 0;
      (day.blocks ?? []).forEach((b) => {
        if (!["place", "stay", "food"].includes(b.type)) return;
        stopNo += 1;
        if (typeof b.lat !== "number" || typeof b.lng !== "number") return;
        routeCoords.push([b.lng, b.lat]);
        const dot = blockMarkerElement(`${stopNo}. ${b.title}`, true);
        dot.textContent = String(stopNo);
        dot.style.fontSize = "9px";
        dot.style.fontWeight = "700";
        dot.style.color = "#fff";
        const marker = new mapboxgl.Marker({ element: dot })
          .setLngLat([b.lng, b.lat])
          .setPopup(new mapboxgl.Popup({ offset: 10, closeButton: false }).setDOMContent(
            popupContent(`${stopNo}. ${b.title}`, b.address)
          ))
          .addTo(map.current!);
        markersRef.current.push(marker);
        bounds.extend([b.lng, b.lat]);
      });
    });

    // Dashed route through the stops, in visiting order
    const geo: any = {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: routeCoords },
    };
    const mapInstance = map.current!;

    // addSource/addLayer throw until the style has finished loading
    const drawRoute = () => {
      if (!mapInstance.isStyleLoaded() || routeCoords.length < 2) return;
      if (mapInstance.getSource("day-route")) {
        (mapInstance.getSource("day-route") as mapboxgl.GeoJSONSource).setData(geo);
        return;
      }
      mapInstance.addSource("day-route", { type: "geojson", data: geo });
      mapInstance.addLayer({
        id: "day-route",
        type: "line",
        source: "day-route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#0ea5e9", "line-width": 2, "line-dasharray": [2, 2] },
      });
    };

    if (mapInstance.isStyleLoaded()) drawRoute();
    else mapInstance.once("load", drawRoute);

    if (activeDay === "all") {
      mapInstance.fitBounds(bounds, { padding: 50, maxZoom: 10 });
    } else {
      const day = itinerary.find((d) => d.day === activeDay);
      if (day) mapInstance.flyTo({ center: [day.lng, day.lat], zoom: 12, duration: 900 });
    }
  }, [itinerary, activeDay]);

  // 8. Resize Map
  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded, mobileView]);

  const displayedDays = activeDay === "all" ? itinerary : itinerary.filter(d => d.day === activeDay);

  async function handleSavePlan(next: "list" | "edit" = "list") {
    setSaving(true);
    setSaveMenuOpen(false);
    try {
      const res = await fetch("/api/plans/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: pageTitle, itinerary, destination, coverImage, sourceChatId: chatId }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const planId = data?.plan?.id;
        if (next === "edit" && planId) router.push(`/Profile/plans/${planId}/edit`);
        else router.push("/Profile/plans");
      } else {
        const data = await res.json();
        alert(data.error || "Failed to save plan");
      }
    } catch (err) {
      alert("Connection error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 flex w-full bg-slate-50 overflow-hidden">

      {/* DESKTOP LEFT & MOBILE CHAT VIEW */}
      <div className={`w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 bg-white border-r border-slate-200 flex-col h-full relative z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)] ${mobileView === 'chat' ? 'flex' : 'hidden lg:flex'}`}>

        <div className="h-16 px-3 border-b border-slate-200 flex items-center justify-between bg-white flex-shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <button
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open chats"
              className="p-2 rounded-full text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-black text-slate-900 truncate">AI Assistant</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => router.push("/PlanWithAI")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              <Plus className="w-3.5 h-3.5" /> New chat
            </button>
            <button
              onClick={() => router.push("/PlanWithAI")}
              aria-label="Close chat"
              className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Context the planner page collected */}
        {(context.startDate || (context.adults ?? 0) + (context.children ?? 0) > 0) && (
          <div className="px-3 py-1.5 border-b border-slate-100 bg-white flex items-center gap-3 text-[11px] font-semibold text-slate-500 shrink-0">
            {context.startDate && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(`${context.startDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                {context.endDate
                  ? ` → ${new Date(`${context.endDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                  : ""}
              </span>
            )}
            {(context.adults ?? 0) + (context.children ?? 0) > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {(context.adults ?? 0) + (context.children ?? 0)} traveler
                {(context.adults ?? 0) + (context.children ?? 0) === 1 ? "" : "s"}
              </span>
            )}
          </div>
        )}

        {otherTab && (
          <div className="px-3 py-2 bg-amber-50 border-b border-amber-200 text-[11px] font-semibold text-amber-900 shrink-0">
            This chat is also open in another tab — edits there may overwrite this one.
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
              <div className={`flex gap-3 max-w-[90%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === "user" ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-800 shadow-sm"}`}>
                  {msg.role === "user" ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-line break-words ${msg.role === "user" ? "bg-slate-800 text-white rounded-tr-sm" : "bg-white border border-slate-200 text-slate-700 rounded-tl-sm shadow-sm"
                  }`}>
                  {msg.content}
                  {msg.failed && (
                    <button
                      onClick={() => {
                        const lastUser = [...messages].reverse().find((m) => m.role === "user");
                        if (lastUser) handleSend(lastUser.content, { retry: true });
                      }}
                      className="mt-2 block px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>

              {msg.quickReplies && msg.quickReplies.length > 0 && !loading && (
                <div className="mt-3 flex flex-wrap gap-2 ml-11">
                  {msg.quickReplies.map((reply, idx) => (
                    <button key={idx} onClick={() => handleSend(reply)} className="min-h-[36px] px-3 py-2 bg-white border border-sky-200 text-sky-700 text-xs font-bold rounded-full hover:bg-sky-50 transition shadow-sm">
                      {reply}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex gap-3 max-w-[90%]">
                <div className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-800 shadow-sm flex items-center justify-center flex-shrink-0"><Sparkles className="w-4 h-4" /></div>
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-2 text-slate-500 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                  <span className="animate-pulse">{loadingText}</span>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="sticky bottom-0 z-10 p-3 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4 bg-white border-t border-slate-200 flex-shrink-0">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="relative flex items-center w-full bg-slate-100 rounded-2xl p-1.5 focus-within:ring-2 focus-within:ring-slate-800 transition-all">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a follow-up question..." className="w-full bg-transparent border-none outline-none pl-3 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-500" />
            <button type="submit" disabled={!input.trim() || loading} className="absolute right-1.5 w-8 h-8 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-colors">
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </form>
        </div>
      </div>

      {/* DESKTOP RIGHT & MOBILE ITINERARY/MAP VIEW */}
      <div className={`flex-1 flex-col h-full bg-white relative overflow-hidden ${mobileView === 'chat' ? 'hidden lg:flex' : 'flex'}`}>

        {/* MOBILE TOP BAR */}
        {isReady && (
          <div className="lg:hidden flex items-center justify-between bg-white border-b border-slate-200 p-3 sticky top-0 z-30 shadow-sm">
            {mobileView === 'map' ? (
              <button onClick={() => setMobileView('itinerary')} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition">
                <X className="w-4 h-4" /> Close Map
              </button>
            ) : (
              <button onClick={() => setMobileView('map')} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition">
                <MapIcon className="w-4 h-4" /> View on Map
              </button>
            )}

            <button
              onClick={() => setMobileView("chat")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-full shadow-sm hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 transition-all active:scale-95"
            >
              <MessageSquare className="w-4 h-4 text-sky-600" />
              Chat
            </button>
          </div>

        )}

        {isReady ? (
          <>
            {/* DESKTOP TOP BAR */}
            <div className="hidden lg:block bg-white border-b border-slate-200 flex-shrink-0 z-30">
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  {coverImage && (
                    <DayThumb
                      image={coverImage}
                      lat={itinerary[0]?.lat}
                      lng={itinerary[0]?.lng}
                      fallback={imageForDay({ title: pageTitle }, "cover")}
                      alt={pageTitle}
                      className="w-9 h-9"
                      rounded="rounded-lg"
                    />
                  )}
                  <h2 className="font-extrabold text-slate-900 text-lg truncate">{pageTitle}</h2>
                </div>
                <div className="relative">
                  <button
                    onClick={() => setSaveMenuOpen((v) => !v)}
                    disabled={saving}
                    className="text-xs font-bold border border-slate-300 text-slate-700 px-3 py-1.5 rounded-full hover:bg-slate-50 transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    {saving ? "Saving..." : "Save itinerary"}
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {saveMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setSaveMenuOpen(false)} />
                      <div className="absolute right-0 top-full mt-1 z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                        <button
                          onClick={() => handleSavePlan("list")}
                          className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Save to My Plans
                        </button>
                        <button
                          onClick={() => handleSavePlan("edit")}
                          className="w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 border-t border-slate-100"
                        >
                          Save & edit itinerary
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="px-6 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
                <button onClick={() => setActiveDay("all")} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${activeDay === "all" ? "bg-slate-900 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}>All Days</button>
                {itinerary.map(day => (
                  <button key={day.day} onClick={() => setActiveDay(day.day)} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}>Day {day.day}</button>
                ))}
              </div>
            </div>

            {/* MAIN CANVAS */}
            <div className="flex-1 flex overflow-hidden relative p-4 lg:p-6 gap-6">

              {/* ITINERARY LIST */}
              <div className={`flex-1 min-w-0 overflow-y-auto space-y-6 ${mobileView === 'map' ? 'hidden lg:block' : 'block'} ${mapExpanded ? 'lg:hidden' : ''}`}>
                {displayedDays.map((day) => {
                  const blocks = day.blocks ?? [];
                  const stopCount = blocks.filter((b) => ["place", "stay", "food"].includes(b.type)).length;
                  const fallback = imageForDay(
                    {
                      title: pageTitle,
                      dayText: itinerary.map((d) => `${d.title} ${d.location ?? ""}`).join(" "),
                      lat: day.lat,
                      lng: day.lng,
                    },
                    day.id ?? String(day.day)
                  );

                  return (
                    <div key={day.id ?? day.day} className="mb-6 last:mb-0">
                      {/* Day header lives OUTSIDE the cards, like a timeline */}
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-sm font-black text-slate-900">Day {day.day}</span>
                        <span className="text-xs font-semibold text-slate-500 truncate">{day.title}</span>
                        {stopCount > 0 && (
                          <span className="ml-auto shrink-0 text-[10px] font-bold text-slate-400">
                            {stopCount} stop{stopCount === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed mb-3 line-clamp-2">{day.desc}</p>

                      {blocks.length > 0 && (
                        <div className="relative pl-4">
                          <div className="absolute left-1 top-2 bottom-2 w-px bg-slate-200" />

                          {(() => {
                            let stopNo = 0;
                            return blocks.map((b, i) => {
                            if (b.type === "transport") {
                              return (
                                <div key={b.id ?? `t-${i}`} className="relative mb-2 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                                  <span className="absolute -left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                    {transportIcon(b.mode)}
                                  </span>
                                  {b.time && <span className="text-slate-400">{b.time}</span>}
                                  <span className="truncate">
                                    {b.from} → {b.to}
                                    {b.title ? ` · ${b.title}` : ""}
                                  </span>
                                </div>
                              );
                            }

                            if (b.type === "note") {
                              return (
                                <div key={b.id ?? `n-${i}`} className="relative mb-2 rounded-lg bg-amber-50 border border-amber-100 px-2.5 py-2">
                                  <p className="text-[11px] font-semibold text-amber-900 leading-relaxed">
                                    <span className="font-black">Note</span>
                                    {b.title ? ` · ${b.title}` : ""}
                                    {b.desc ? ` — ${b.desc}` : ""}
                                  </p>
                                </div>
                              );
                            }

                            stopNo += 1;
                            return (
                              <button
                                key={b.id ?? `s-${i}`}
                                onClick={() => {
                                  if (typeof b.lat === "number" && typeof b.lng === "number" && map.current) {
                                    map.current.flyTo({ center: [b.lng, b.lat], zoom: 15, duration: 800 });
                                  }
                                }}
                                className="ml-3 w-[calc(100%-0.75rem)] mb-2 flex items-stretch gap-3 rounded-xl border border-slate-200 bg-white p-2 text-left hover:border-sky-300 hover:shadow-sm transition"
                              >
                                <StopThumb
                                  block={b}
                                  fallback={fallback}
                                  className="w-[72px] h-[72px] shrink-0 rounded-lg object-cover bg-slate-100"
                                />
                                <div className="min-w-0 flex-1 py-0.5">
                                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                                    <span className="w-4 h-4 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                                      {stopNo}
                                    </span>
                                    <span>{blockIcon(b.type)}</span>
                                    <span className="uppercase tracking-wide">{b.type}</span>
                                  </div>
                                  <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{b.title}</p>
                                  {b.address && <p className="text-[11px] text-slate-500 truncate">{b.address}</p>}
                                  {b.desc && <p className="text-[10px] text-slate-400 truncate mt-0.5">{b.desc}</p>}
                                </div>
                              </button>
                            );
                          });
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* MAP CONTAINER */}
              <div className={`transition-all duration-300 ${mapExpanded ? "w-full h-full absolute inset-0 z-40 p-6 bg-white" : "lg:w-[45%] flex-shrink-0 h-full w-full"} ${mobileView === 'itinerary' ? 'hidden lg:block' : 'block'}`}>
                <div className="w-full h-full rounded-3xl overflow-hidden relative border border-slate-200 shadow-sm bg-slate-100">
                  <div ref={mapContainer} className="w-full h-full" />

                  {mapFailed && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50 text-center px-6">
                      <p className="text-xs font-semibold text-slate-500">
                        The map couldn’t load on this device. Your itinerary is still available on the left.
                      </p>
                    </div>
                  )}

                  {/* Desktop Expand */}
                  <button onClick={() => setMapExpanded(!mapExpanded)} className="hidden lg:flex absolute top-4 left-4 z-30 bg-white p-2.5 rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition">
                    {mapExpanded ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                  </button>

                  {/* Desktop Map Expanded */}
                  {mapExpanded && (
                    <div className="hidden lg:flex absolute bottom-6 left-6 right-6 z-30 overflow-x-auto no-scrollbar items-center gap-2 pb-2">
                      <button onClick={() => setActiveDay("all")} className={`px-4 py-2 rounded-xl shadow-lg text-xs font-bold whitespace-nowrap bg-white hover:bg-slate-50 transition`}>All Days</button>
                      {itinerary.map(day => (
                        <div key={day.day} onClick={() => setActiveDay(day.day)} className="cursor-pointer flex-shrink-0 w-[280px] bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden flex">
                          <div className="w-[80px] h-[80px] bg-slate-200 flex-shrink-0">
                            <img
                              src={imageForDay({ title: pageTitle, dayText: itinerary.map((d) => `${d.title} ${d.location ?? ""}`).join(" "), lat: day.lat, lng: day.lng }, `thumb-${day.day}`)}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3 flex-1">
                            <div className="text-xs font-bold text-slate-500 mb-1">Day {day.day}</div>
                            <div className="text-sm font-bold text-slate-900 leading-tight line-clamp-2">{day.title}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Mobile Map */}
                  {mobileView === 'map' && (
                    <div className="lg:hidden absolute bottom-4 left-0 right-0 z-30 overflow-x-auto no-scrollbar flex items-center gap-2 px-4 pb-2">
                      {itinerary.map(day => (
                        <div key={day.day} onClick={() => setActiveDay(day.day)} className="cursor-pointer flex-shrink-0 w-[240px] bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden flex">
                          <div className="w-[70px] h-[70px] bg-slate-200 flex-shrink-0">
                            <img
                              src={imageForDay({ title: pageTitle, dayText: itinerary.map((d) => `${d.title} ${d.location ?? ""}`).join(" "), lat: day.lat, lng: day.lng }, `thumb-${day.day}`)}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2 flex-1 flex flex-col justify-center">
                            <div className="text-[10px] font-bold text-slate-500 mb-0.5">Day {day.day}</div>
                            <div className="text-xs font-bold text-slate-900 leading-tight line-clamp-2">{day.title}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </>
        ) : (
          /* COACH STATE — nothing generated yet */
          <div className={`flex-1 overflow-y-auto p-6 bg-white ${mobileView === "chat" ? "hidden lg:flex" : "flex"} flex-col`}>
            <div className="max-w-md mx-auto text-center mt-6 sm:mt-10">
              <div className="w-16 h-16 bg-sky-50 text-sky-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Compass className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">Recommendations will show up here</h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Answer a couple of questions on the left and your day-by-day plan, map and stops appear in this space.
              </p>
            </div>

            <div className="max-w-md mx-auto mt-7 space-y-2.5 w-full">
              {[
                "Tell me your dates and I'll check the season",
                "Not sure where to go? Ask for 4 days out of Kathmandu",
                "Say “make it a trek” and I'll add permits and altitude",
              ].map((tip) => (
                <div key={tip} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm">
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-xs text-slate-600 font-medium">{tip}</span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setMobileView("chat")}
              className="mt-8 lg:hidden mx-auto px-6 py-3 bg-slate-900 text-white font-bold rounded-xl flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" /> Go to chat
            </button>
          </div>
        )}
      </div>

      <ChatsDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
    </div >
  );
}

export default function AIChatPage() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center">Loading Planner...</div>}>
      <ChatContent />
    </Suspense>
  );
}
