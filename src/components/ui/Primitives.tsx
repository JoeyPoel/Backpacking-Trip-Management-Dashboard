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
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  NEEDS_LIVE_CHECK: {
    label: "Needs Live Check",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  CONDITIONAL_WEATHER_HAZARD: {
    label: "Weather / Hazard",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  ESTIMATE_IN_DOC: {
    label: "Doc Estimate",
    className: "bg-stone-100 text-stone-700 border-stone-200",
  },
};

/**
 * Displays the explicit certainty badge (`VERIFIED_IN_DOC`, `NEEDS_LIVE_CHECK`, etc.).
 */
export function VerificationBadge({
  status,
  className,
}: {
  status: VerificationStatusType | string;
  className?: string;
}) {
  const key = (status in VERIFICATION_STYLES
    ? status
    : "VERIFIED_IN_DOC") as VerificationStatusType;
  const config = VERIFICATION_STYLES[key];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        config.className,
        className,
      )}
    >
      {key === "VERIFIED_IN_DOC" && <CheckCircle2 className="h-3 w-3" />}
      {key === "NEEDS_LIVE_CHECK" && <AlertTriangle className="h-3 w-3" />}
      {key === "CONDITIONAL_WEATHER_HAZARD" && <CloudRain className="h-3 w-3" />}
      {key === "ESTIMATE_IN_DOC" && <Info className="h-3 w-3" />}
      {config.label}
    </span>
  );
}

const PILL_STYLES: Record<string, string> = {
  BOOKED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  MITIGATED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  TARGETED: "bg-sky-50 text-sky-700 border-sky-200",
  TARGET_LOCKED: "bg-sky-50 text-sky-700 border-sky-200",
  ALERT_SET: "bg-sky-50 text-sky-700 border-sky-200",
  IN_PROGRESS: "bg-sky-50 text-sky-700 border-sky-200",
  MONITORING: "bg-amber-50 text-amber-800 border-amber-200",
  HIGH: "bg-amber-50 text-amber-800 border-amber-200",
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  OPEN: "bg-rose-50 text-rose-700 border-rose-200",
  UNBOOKED: "bg-stone-100 text-stone-700 border-stone-200",
  RESEARCHING: "bg-stone-100 text-stone-700 border-stone-200",
  TODO: "bg-stone-100 text-stone-700 border-stone-200",
  MEDIUM: "bg-stone-100 text-stone-700 border-stone-200",
  LOW: "bg-stone-50 text-stone-600 border-stone-200",
  SKIPPED: "bg-stone-50 text-stone-500 border-stone-200",
};

/**
 * Renders a semantic status or priority pill.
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
  const style = PILL_STYLES[value] ?? "bg-stone-100 text-stone-700 border-stone-200";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        style,
        className,
      )}
    >
      {label ?? value.replace(/_/g, " ")}
    </span>
  );
}

/**
 * Renders a color-coded country badge (`TH`, `MY`, `SG`, `ID`, or any ISO code) using COUNTRY_THEMES.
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
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        theme.badgeClass,
        className,
      )}
    >
      <span
        style={{ backgroundColor: theme.dotHex }}
        className="h-1.5 w-1.5 rounded-full"
      />
      <span>{showName ? theme.name : theme.code}</span>
    </span>
  );
}

/**
 * Renders the prominent OFFICIAL GOV badge for `.go.th` / `.gov.my` / `.gov.sg` / `.go.id` domains.
 */
export function OfficialGovBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
      <ShieldCheck className="h-3 w-3" />
      OFFICIAL GOV
    </span>
  );
}

/**
 * Warm elevated card container with subtle border and light shadow.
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
        "rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition-colors",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Editorial page header using Fraunces display typography and crisp subtitle.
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
    <div className="flex flex-col gap-3 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-stone-600">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
