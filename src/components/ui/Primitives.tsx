import type { CSSProperties, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CloudRain, Info, ShieldCheck } from "lucide-react";
import { getCountryTheme } from "@/lib/destination-media";
import { cn } from "@/lib/utils";

export type VerificationStatusType =
  | "VERIFIED_IN_DOC"
  | "NEEDS_LIVE_CHECK"
  | "CONDITIONAL_WEATHER_HAZARD"
  | "ESTIMATE_IN_DOC";

const VERIFICATION_STYLES: Record<
  VerificationStatusType,
  { label: string; className: string }
> = {
  VERIFIED_IN_DOC: {
    label: "Verified",
    className: "bg-emerald-100 text-emerald-950 border-emerald-400",
  },
  NEEDS_LIVE_CHECK: {
    label: "Live Check",
    className: "bg-amber-300 text-stone-950 border-amber-500",
  },
  CONDITIONAL_WEATHER_HAZARD: {
    label: "Weather / Hazard",
    className: "bg-rose-600 text-white border-rose-700",
  },
  ESTIMATE_IN_DOC: {
    label: "Estimate",
    className: "bg-stone-200 text-stone-900 border-stone-400",
  },
};

/**
 * Displays a high-contrast certainty badge. Pass `hideWhenVerified` on dense lists
 * so caution/hazard tags stand out without visual noise.
 */
export function VerificationBadge({
  status,
  hideWhenVerified = false,
  className,
}: {
  status: VerificationStatusType | string;
  hideWhenVerified?: boolean;
  className?: string;
}) {
  const key = (status in VERIFICATION_STYLES
    ? status
    : "VERIFIED_IN_DOC") as VerificationStatusType;
  if (hideWhenVerified && key === "VERIFIED_IN_DOC") return null;
  const config = VERIFICATION_STYLES[key];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        config.className,
        className,
      )}
    >
      {key === "VERIFIED_IN_DOC" && <CheckCircle2 className="h-3.5 w-3.5" />}
      {key === "NEEDS_LIVE_CHECK" && <AlertTriangle className="h-3.5 w-3.5" />}
      {key === "CONDITIONAL_WEATHER_HAZARD" && <CloudRain className="h-3.5 w-3.5" />}
      {key === "ESTIMATE_IN_DOC" && <Info className="h-3.5 w-3.5" />}
      {config.label}
    </span>
  );
}

const PILL_STYLES: Record<string, string> = {
  BOOKED: "bg-emerald-700 text-white border-emerald-800",
  COMPLETED: "bg-emerald-700 text-white border-emerald-800",
  DONE: "bg-emerald-700 text-white border-emerald-800",
  MITIGATED: "bg-emerald-700 text-white border-emerald-800",
  TARGETED: "bg-sky-700 text-white border-sky-800",
  TARGET_LOCKED: "bg-sky-700 text-white border-sky-800",
  ALERT_SET: "bg-sky-700 text-white border-sky-800",
  IN_PROGRESS: "bg-sky-700 text-white border-sky-800",
  MONITORING: "bg-amber-400 text-stone-950 border-amber-500",
  HIGH: "bg-amber-400 text-stone-950 border-amber-500",
  CRITICAL: "bg-rose-600 text-white border-rose-700",
  OPEN: "bg-rose-600 text-white border-rose-700",
  UNBOOKED: "bg-stone-200 text-stone-900 border-stone-400",
  RESEARCHING: "bg-stone-200 text-stone-900 border-stone-400",
  TODO: "bg-stone-200 text-stone-900 border-stone-400",
  MEDIUM: "bg-stone-200 text-stone-900 border-stone-400",
  LOW: "bg-stone-100 text-stone-700 border-stone-300",
  SKIPPED: "bg-stone-100 text-stone-700 border-stone-300",
};

/**
 * Renders a bold, high-contrast semantic status or priority pill.
 */
export function StatusPill({
  value,
  label,
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const style = PILL_STYLES[value] ?? "bg-stone-200 text-stone-900 border-stone-400";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        style,
        className,
      )}
    >
      {label ?? value.replace(/_/g, " ")}
    </span>
  );
}

/**
 * Renders a bold solid color-coded country badge (`TH`, `MY`, `SG`, `ID`, `KH`, `VN`, `LA`).
 */
export function CountryBadge({
  countryCode,
  countryName,
  showName = false,
  className,
}: {
  countryCode: string | null | undefined;
  countryName?: string;
  showName?: boolean;
  className?: string;
}) {
  const theme = getCountryTheme(countryCode, countryName);
  return (
    <span
      style={{ backgroundColor: theme.barHex, color: "#FFFFFF" }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shadow-sm",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
      <span>{showName ? theme.name : theme.code}</span>
    </span>
  );
}

/**
 * Renders the prominent solid OFFICIAL GOV badge for government immigration/advisory portals.
 */
export function OfficialGovBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-800 bg-emerald-700 px-2.5 py-0.5 text-xs font-semibold text-white whitespace-nowrap">
      <ShieldCheck className="h-3.5 w-3.5" />
      OFFICIAL GOV
    </span>
  );
}

/**
 * Pure-white elevated card container designed for sharp contrast against the `#E6E3DB` canvas.
 */
export function Card({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn(
        "rounded-2xl border border-stone-300/90 bg-white shadow-[0_2px_6px_rgba(28,25,23,0.07)] transition-colors",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Editorial page header using Fraunces display typography and high-contrast subtitle.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-stone-300 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-stone-950 sm:text-[32px]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-stone-700">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
