"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  Mountain, Sparkles, Send, User, Maximize2, Minimize2, X, Loader2,
  Compass, Lightbulb, Save, Map as MapIcon, MessageSquare, ChevronLeft
} from "lucide-react";

type Message = {
  role: "user" | "ai";
  content: string;
  quickReplies?: string[];
};

type DayPlan = {
  day: number;
  title: string;
  desc: string;
  alt: string;
  time: string;
  lat: number;
  lng: number;
};

const LOADING_MESSAGES = [
  "Digging into the details...",
  "Mapping out the best routes...",
  "Checking permit requirements...",
  "Finding hidden gems...",
  "Calculating altitudes and distances...",
  "Building your custom itinerary..."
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


  // 1. Initial Load
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Always grab the initial prompt to set the title
    const initialPrompt = localStorage.getItem(`mht_prompt_${chatId}`);
    if (initialPrompt) {
      setPageTitle(initialPrompt.charAt(0).toUpperCase() + initialPrompt.slice(1));
    }

    const savedDraft = localStorage.getItem(`mht_chat_${chatId}`);
    if (savedDraft) {
      const parsed = JSON.parse(savedDraft);
      setMessages(parsed.messages || []);
      setItinerary(parsed.itinerary || []);
      setIsReady(parsed.isReady || false);
    } else {
      if (initialPrompt) {
        handleSend(initialPrompt);
      } else {
        router.push("/PlanWithAI");
      }
    }
  }, [chatId, router]);

  // 2. Save Draft
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`mht_chat_${chatId}`, JSON.stringify({ messages, itinerary, isReady }));
    }
  }, [messages, itinerary, isReady, chatId]);

  // 3. Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, mobileView]);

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
  async function handleSend(text: string) {
    if (!text.trim()) return;
    const userMsg: Message = { role: "user", content: text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newHistory.map(m => ({ role: m.role, content: m.content })) }),
      });
      const data = await res.json();

      const aiMsg: Message = {
        role: "ai",
        content: data.chat_reply || "Sorry, I didn't catch that.",
        quickReplies: data.quickReplies || []
      };

      setMessages(prev => [...prev, aiMsg]);

      if (data.isReadyForItinerary && data.itinerary?.length > 0) {
        setIsReady(true);
        setItinerary(data.itinerary);
        if (window.innerWidth < 1024) setMobileView("map");
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: "ai", content: "Connection error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  // 6. Map Init
  useEffect(() => {
    if (map.current || !mapContainer.current || !isReady) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [84.1240, 28.3949],
      zoom: 7,
      attributionControl: false,
    });
  }, [isReady]);

  // 7. Map Pins & Fit Bounds
  useEffect(() => {
    if (!map.current || itinerary.length === 0) return;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Create bounding box to fit all pins
    const bounds = new mapboxgl.LngLatBounds();

    itinerary.forEach((day) => {
      const isActive = activeDay === day.day;
      const color = isActive || activeDay === "all" ? "#0284c7" : "#64748b";
      const marker = new mapboxgl.Marker({ color, scale: isActive ? 1.3 : 1 })
        .setLngLat([day.lng, day.lat])
        .addTo(map.current!);

      markersRef.current.push(marker);
      bounds.extend([day.lng, day.lat]);
    });

    // Auto-fit map to show all pins if "All Days" is selected
    if (activeDay === "all") {
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 10 });
    } else {
      // Zoom into specific day
      const day = itinerary.find(d => d.day === activeDay);
      if (day) map.current.flyTo({ center: [day.lng, day.lat], zoom: 11, duration: 1000 });
    }
  }, [itinerary, activeDay]);

  // 8. Resize Map
  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded, mobileView]);

  const displayedDays = activeDay === "all" ? itinerary : itinerary.filter(d => d.day === activeDay);

  async function handleSavePlan() {
    setSaving(true);
    try {
      const res = await fetch("/api/plans/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: pageTitle, itinerary: itinerary }),
      });

      if (res.ok) {
        // Success! Send them to the plans page
        router.push("/Profile/plans");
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
    <div className="flex h-[calc(100dvh-64px)] w-full bg-slate-50 overflow-hidden">

      {/* DESKTOP LEFT & MOBILE CHAT VIEW */}
      <div className={`w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 bg-white border-r border-slate-200 flex-col h-full relative z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)] ${mobileView === 'chat' ? 'flex' : 'hidden lg:flex'}`}>

        <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between bg-white flex-shrink-0">
          <div className="flex items-center gap-2">
            <button onClick={() => setMobileView("itinerary")} className="lg:hidden p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-600 transition">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-700 uppercase tracking-wide">
              <Sparkles className="w-3 h-3" /> AI Planner
            </span>
          </div>

          {/* Desktop Close (Does not delete draft anymore) */}
          {/* <button onClick={() => router.push("/PlanWithAI")} className="hidden lg:flex p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition">
            <X className="w-5 h-5" />
          </button> */}

          {/* Mobile Close */}
          <button onClick={() => setMobileView("itinerary")} className="lg:hidden p-2 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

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
                </div>
              </div>

              {msg.quickReplies && msg.quickReplies.length > 0 && !loading && (
                <div className="mt-3 flex flex-wrap gap-2 ml-11">
                  {msg.quickReplies.map((reply, idx) => (
                    <button key={idx} onClick={() => handleSend(reply)} className="px-3 py-1.5 bg-white border border-sky-200 text-sky-700 text-xs font-bold rounded-full hover:bg-sky-50 transition shadow-sm">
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

        <div className="p-4 bg-white border-t border-slate-200 flex-shrink-0">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="relative flex items-center w-full bg-slate-100 rounded-2xl p-1.5 focus-within:ring-2 focus-within:ring-slate-800 transition-all">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a follow-up question..." className="w-full bg-transparent border-none outline-none pl-3 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-500" />
            <button type="submit" disabled={!input.trim()} className="absolute right-1.5 w-8 h-8 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-colors">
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
                <h2 className="font-extrabold text-slate-900 text-lg">{pageTitle}</h2>
                <button
                  onClick={handleSavePlan}
                  disabled={saving}
                  className="text-xs font-bold border border-slate-300 text-slate-700 px-3 py-1.5 rounded-full hover:bg-slate-50 transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {saving ? "Saving..." : "Save Plan"}
                </button>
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
                {displayedDays.map((day) => (
                  <div key={day.day} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row gap-5 hover:shadow-md transition">
                    <div className="w-full sm:w-[200px] h-[140px] rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                      <img src={`https://source.unsplash.com/random/400x300/?nepal,mountain&sig=${day.day}`} alt={day.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col justify-center">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-bold text-slate-400">Day {day.day}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sm font-medium text-slate-500">{day.time}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-2">{day.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">{day.desc}</p>
                      <div className="flex items-center gap-3 mt-auto">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                          <Mountain className="w-3.5 h-3.5" /> {day.alt}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* MAP CONTAINER */}
              <div className={`transition-all duration-300 ${mapExpanded ? "w-full h-full absolute inset-0 z-40 p-6 bg-white" : "lg:w-[45%] flex-shrink-0 h-full w-full"} ${mobileView === 'itinerary' ? 'hidden lg:block' : 'block'}`}>
                <div className="w-full h-full rounded-3xl overflow-hidden relative border border-slate-200 shadow-sm bg-slate-100">
                  <div ref={mapContainer} className="w-full h-full" />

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
                            <img src={`https://source.unsplash.com/random/100x100/?nepal&sig=${day.day}`} className="w-full h-full object-cover" />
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
                            <img src={`https://source.unsplash.com/random/100x100/?nepal&sig=${day.day}`} className="w-full h-full object-cover" />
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
          /* IDLE STATE */
          <div className={`flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/30 ${mobileView === 'chat' ? 'hidden' : 'flex'}`}>
            <div className="w-20 h-20 bg-sky-100 text-sky-600 rounded-full flex items-center justify-center mb-6 shadow-sm">
              <Compass className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Your itinerary will appear here</h2>
            <p className="text-slate-500 text-sm max-w-md mb-8">
              I need a few more details before I can build your custom map and day-by-day plan. Answer the questions on the left to get started.
            </p>
            <div className="w-full max-w-md space-y-3">
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 text-left shadow-sm">
                <Lightbulb className="w-5 h-5 text-amber-500 flex-shrink-0" />
                <span className="text-xs text-slate-600 font-medium">Tip: Tell me who is traveling with you</span>
              </div>
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 text-left shadow-sm">
                <Lightbulb className="w-5 h-5 text-amber-500 flex-shrink-0" />
                <span className="text-xs text-slate-600 font-medium">Tip: Let me know how many days you have</span>
              </div>
            </div>

            {/* Mobile Chat Button in Idle State */}
            <button onClick={() => setMobileView("chat")} className="mt-8 lg:hidden px-6 py-3 bg-slate-900 text-white font-bold rounded-xl shadow-lg flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> Go to Chat
            </button>
          </div>
        )}
      </div>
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
