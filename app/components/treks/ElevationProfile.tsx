import { Mountain } from "lucide-react";
import type { RouteProfilePoint } from "@/lib/trekSections";

type Props = {
  points: RouteProfilePoint[];
  highPointM?: number;
  highPointName?: string;
};

const WIDTH = 700;
const HEIGHT = 245;
const PAD = { top: 26, right: 18, bottom: 42, left: 52 };

/**
 * Sleeping-altitude profile. Pure SVG (no chart dependency, no client JS) so it
 * renders on the server and prints/exports cleanly.
 */
export default function ElevationProfile({ points, highPointM, highPointName }: Props) {
  if (points.length < 2) return null;

  const values = points.flatMap((point) => [point.sleepM, point.maxM ?? point.sleepM]);
  if (highPointM !== undefined) values.push(highPointM);

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const min = Math.floor((rawMin - 200) / 500) * 500;
  const max = Math.ceil((rawMax + 200) / 500) * 500;

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const x = (index: number) =>
    PAD.left + (points.length === 1 ? plotW / 2 : (index / (points.length - 1)) * plotW);
  const y = (meters: number) => PAD.top + (1 - (meters - min) / (max - min)) * plotH;

  const line = points.map((point, index) => `${x(index)},${y(point.sleepM)}`).join(" ");
  const area = `${PAD.left},${PAD.top + plotH} ${line} ${x(points.length - 1)},${PAD.top + plotH}`;

  const ticks = [max, Math.round((max + min) / 2 / 100) * 100, min];
  const labelEvery = Math.max(1, Math.ceil(points.length / 7));

  return (
    <figure className="mt-4">
      <div className="-mx-1 overflow-x-auto px-1">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full min-w-[530px]"
        role="img"
        aria-label={`Sleeping altitude from ${points[0].sleepM.toLocaleString()} m at ${points[0].label} to ${points[points.length - 1].sleepM.toLocaleString()} m at ${points[points.length - 1].label}.`}
      >
        <defs>
          <linearGradient id="elevation-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {tick.toLocaleString()}
            </text>
          </g>
        ))}

        <polygon points={area} fill="url(#elevation-fill)" />
        <polyline points={line} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinejoin="round" />

        {points.map((point, index) => (
          <g key={`${point.day}-${point.label}`}>
            {point.acclim && (
              <circle cx={x(index)} cy={y(point.sleepM)} r="5.5" fill="#f59e0b" stroke="#fff" strokeWidth="2" />
            )}
            {point.maxM !== undefined && point.maxM !== point.sleepM && (
              <g>
                <line
                  x1={x(index)}
                  x2={x(index)}
                  y1={y(point.sleepM)}
                  y2={y(point.maxM)}
                  stroke="#f97316"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <circle cx={x(index)} cy={y(point.maxM)} r="3.5" fill="#f97316" />
              </g>
            )}
            {highPointM !== undefined && point.maxM === highPointM && (
              <text
                x={x(index)}
                y={y(highPointM) - 12}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#ea580c"
              >
                {highPointName ?? "High point"} · {highPointM.toLocaleString()} m
              </text>
            )}
          </g>
        ))}

        {points.map((point, index) =>
          index % labelEvery === 0 || index === points.length - 1 ? (
            <text
              key={`label-${point.day}`}
              x={x(index)}
              y={HEIGHT - PAD.bottom + 18}
              textAnchor="middle"
              fontSize="11"
              fill="#64748b"
            >
              D{point.day}
            </text>
          ) : null
        )}
      </svg>
      </div>

      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-sky-600" /> Sleeping altitude
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" /> Acclimatisation night
        </span>
        {highPointM !== undefined && (
          <span className="inline-flex items-center gap-1.5">
            <Mountain className="h-3 w-3 text-orange-500" /> High point {highPointM.toLocaleString()} m
          </span>
        )}
      </figcaption>
    </figure>
  );
}
