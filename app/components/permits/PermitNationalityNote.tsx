import Link from "next/link";
import PermitInfoTip from "./PermitInfoTip";
import { SAARC_COUNTRIES } from "@/lib/saarc";

/**
 * Plain-language key to the nationality groups used across permit rates.
 * It is definitional UI copy, not permit content; actual rates stay in the DB.
 */
export default function PermitNationalityNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs leading-5 text-slate-500 ${className}`}>
      Fees and requirements differ by nationality.{" "}
      <span className="font-bold text-slate-700">International</span> includes{" "}
      <span className="font-bold text-slate-700">China</span>;{" "}
      <span className="inline-flex items-center gap-1 font-bold text-slate-700">
        SAARC
        <PermitInfoTip label="SAARC countries">
          <strong>SAARC countries:</strong> {SAARC_COUNTRIES.join(", ")}. SAARC rates
          apply to these nationals; Nepal has its own rate.
        </PermitInfoTip>
      </span>{" "}
      includes India and other SAARC countries except Nepal;{" "}
      <span className="font-bold text-slate-700">Nepali</span> has its own rate unless a
      permit says otherwise.{" "}
      <Link
        href="/Nepal-Permits#finder"
        className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
      >
        Check my permits →
      </Link>
    </p>
  );
}
