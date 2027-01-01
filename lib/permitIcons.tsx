import type { ComponentType } from "react";
import {
  Clapperboard,
  Drone,
  FileText,
  Globe,
  HouseHeart,
  Kayak,
  Lock,
  MountainSnow,
  ShieldBan,
  ShieldPlus,
  Stamp,
  Ticket,
} from "lucide-react";

export type PermitIcon = ComponentType<{ className?: string }>;

/** Tabler "trekking" icon, provided as custom SVG for the trekking category. */
export function TrekkingIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M10 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" />
      <path d="M7 21l2 -4" />
      <path d="M13 21v-4l-3 -3l1 -6l3 4l3 2" />
      <path d="M10 14l-1.827 -1.218a2 2 0 0 1 -.831 -2.15l.28 -1.117a2 2 0 0 1 1.939 -1.515h1.439l4 1l3 -2" />
      <path d="M17 12v9" />
      <path d="M16 20h2" />
    </svg>
  );
}

/** Icons shared by category cards, search results and category pages. */
export const PERMIT_CATEGORY_ICONS: Record<string, PermitIcon> = {
  entry: Globe,
  trekking: TrekkingIcon,
  climbing: MountainSnow,
  special: Lock,
};

/** Icons shared by subcategory cards and anywhere a subcategory is listed. */
export const PERMIT_SUBCATEGORY_ICONS: Record<string, PermitIcon> = {
  tims: FileText,
  "tourist-visa": Stamp,
  "protected-area": ShieldPlus,
  "restricted-area": ShieldBan,
  "local-municipality": HouseHeart,
  "trekking-peaks": TrekkingIcon,
  "expedition-peaks": MountainSnow,
  drone: Drone,
  filming: Clapperboard,
  heritage: Ticket,
  adventure: Kayak,
};
