import { CalendarCheck, Flag, MapPin, Route as RouteIcon, TrendingUp } from "lucide-react";
import type { RouteData } from "@/lib/trekSections";

type Props = {
  route: RouteData | null;
  fallback: {
    startPoint: string;
    endPoint: string;
    distanceKm: number | null;
    maxAltitudeM: number;
    startAltitudeM?: number | null;
    endAltitudeM?: number | null;
    highPointName?: string | null;
    highPointM?: number | null;
    destinationName?: string | null;
    destinationM?: number | null;
    routeType?: string | null;
  };
};

const formatM = (meters?: number | null) =>
  meters === undefined || meters === null ? undefined : `${meters.toLocaleString()} m`;

/** Five-stat route row, mirroring the reference: icon, label, value (elevation). */
export default function RouteStats({ route, fallback }: Props) {
  const startName = route?.startName ?? fallback.startPoint;
  const endName = route?.endName ?? fallback.endPoint;
  const distance = route?.distanceKm ?? fallback.distanceKm ?? undefined;

  const items = [
    {
      id: "start",
      icon: Flag,
      label: "Start",
      name: startName,
      elevation: route?.startElevationM ?? fallback.startAltitudeM,
    },
    {
      id: "high",
      icon: TrendingUp,
      label: route?.highPointName || fallback.highPointName ? "High Point" : "Max Altitude",
      name:
        route?.highPointName ??
        fallback.highPointName ??
        `${fallback.maxAltitudeM.toLocaleString()} m`,
      elevation:
        route?.highPointName || fallback.highPointName
          ? route?.highPointM ?? fallback.highPointM ?? fallback.maxAltitudeM
          : undefined,
    },
    {
      id: "destination",
      icon: MapPin,
      label: "Destination",
      name: route?.destinationName ?? fallback.destinationName,
      elevation: route?.destinationM ?? fallback.destinationM,
    },
    {
      id: "end",
      icon: CalendarCheck,
      label: "End",
      name: endName,
      elevation: route?.endElevationM ?? fallback.endAltitudeM,
    },
    {
      id: "distance",
      icon: RouteIcon,
      label: "Total Distance",
      name: distance !== undefined ? `${distance} km` : undefined,
      suffix: route?.routeType ?? fallback.routeType,
    },
  ].filter((item) => item.name);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.id} className="flex min-w-0 items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden />
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {item.label}
                </dt>
                <dd className="mt-0.5 break-words text-[13px] leading-5 text-slate-900">
                  <span className="font-extrabold">{item.name}</span>
                  {"elevation" in item && item.elevation !== undefined && (
                    <span className="font-semibold text-slate-500"> ({formatM(item.elevation)})</span>
                  )}
                  {"suffix" in item && item.suffix && (
                    <span className="font-semibold text-slate-500"> {item.suffix}</span>
                  )}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
