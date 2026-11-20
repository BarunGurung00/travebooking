"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Mountain, Clock, Home } from "lucide-react";

type ItineraryDay = {
  day: number;
  title: string;
  desc: string;
  distance: string;
  elevation: string;
  duration: string;
  accommodation: string;
};

const EBC_ITINERARY: ItineraryDay[] = [
  {
    day: 1,
    title: "Arrival in Kathmandu",
    desc: "Arrive at Tribhuvan International Airport. Our representative will meet you and transfer you to your hotel in Thamel. In the evening, enjoy a pre-trek briefing with your guide.",
    distance: "N/A",
    elevation: "1,400m",
    duration: "1 hr drive",
    accommodation: "Hotel in Kathmandu",
  },
  {
    day: 2,
    title: "Fly to Lukla & Trek to Phakding",
    desc: "Early morning scenic flight to Lukla (2,860m). Begin your trek descending gently to the Dudh Koshi river, passing through Sherpa villages and crossing suspension bridges.",
    distance: "8 km",
    elevation: "2,610m",
    duration: "3-4 hrs",
    accommodation: "Teahouse in Phakding",
  },
  {
    day: 3,
    title: "Trek to Namche Bazaar",
    desc: "Cross the famous Hillary Suspension Bridge and enter the Sagarmatha National Park. A steep climb through pine forests leads you to the Sherpa capital of Namche Bazaar.",
    distance: "11 km",
    elevation: "3,440m",
    duration: "5-6 hrs",
    accommodation: "Teahouse in Namche",
  },
  {
    day: 4,
    title: "Acclimatization Day in Namche",
    desc: "Rest day to adjust to the altitude. Hike to the Everest View Hotel for your first glimpse of Mt. Everest, then visit the Sherpa Museum and local bakeries.",
    distance: "N/A",
    elevation: "3,440m",
    duration: "2-3 hrs",
    accommodation: "Teahouse in Namche",
  },
  {
    day: 5,
    title: "Trek to Tengboche",
    desc: "Trek through rhododendron forests with stunning views of Ama Dablam. Descend to Phunki Tenga and climb to the famous Tengboche Monastery, the largest in the Khumbu region.",
    distance: "10 km",
    elevation: "3,860m",
    duration: "4-5 hrs",
    accommodation: "Teahouse in Tengboche",
  },
];

export default function TrekItinerary() {
  const [openDay, setOpenDay] = useState<number | null>(1);

  return (
    <div className="space-y-4">
      {EBC_ITINERARY.map((item) => {
        const isOpen = openDay === item.day;
        
        return (
          <div key={item.day} className="relative group">
            {/* Timeline Line */}
            <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-slate-200 group-last:hidden" />

            <div 
              className={`relative bg-white border rounded-2xl transition-all duration-300 ${
                isOpen ? "border-sky-500 shadow-md" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* Header (Always visible) */}
              <button 
                onClick={() => setOpenDay(isOpen ? null : item.day)}
                className="w-full flex items-start sm:items-center justify-between p-4 sm:p-5 text-left"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold flex-shrink-0 z-10 ${
                    isOpen ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  }`}>
                    {item.day}
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">{item.title}</h3>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1"><Mountain className="w-3.5 h-3.5" /> {item.elevation}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {item.duration}</span>
                      <span className="hidden sm:flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {item.distance}</span>
                    </div>
                  </div>
                </div>
                <div className={`p-1.5 rounded-full flex-shrink-0 transition-colors ${isOpen ? "bg-sky-50 text-sky-600" : "bg-slate-50 text-slate-400"}`}>
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              {/* Expanded Content */}
              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 pt-0 sm:pl-[60px] animate-in fade-in slide-in-from-top-2 duration-300">
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {item.desc}
                  </p>
                  
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 text-xs text-slate-700">
                      <Home className="w-4 h-4 text-slate-400" />
                      <span className="font-bold">Stay:</span> {item.accommodation}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
