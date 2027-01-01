import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function AIPlannerCard() {
  return (
    <Link href="/PlanWithAI" className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sky-50">
        <Image
          src="/images/home/planner-editor.webp"
          alt="The MyHimalayanTrip itinerary editor"
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="object-cover object-[30%_center] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-sky-700 backdrop-blur">
          <Sparkles className="w-3 h-3 ai-sparkle-rainbow ai-sparkle" />
          AI
        </span>
      </div>

      <div className="pt-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-sky-600">
          Plan with AI
        </p>
        <h3 className="mt-0.5 text-[14px] font-bold leading-snug text-slate-900 line-clamp-2 group-hover:text-sky-700 sm:text-[15px]">
          Explore it. Edit it. Make it yours.
        </h3>
        <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
          A day-by-day itinerary you can change.
        </p>
      </div>
    </Link>
  );
}
