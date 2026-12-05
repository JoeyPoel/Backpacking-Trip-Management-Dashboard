import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CloudRain, Info, ShieldCheck } from "lucide-react";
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
    className: "bg-zinc-100 text-zinc-700 border-zinc-200",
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
  TARGETED: "bg-blue-50 text-blue-700 border-blue-200",
  TARGET_LOCKED: "bg-blue-50 text-blue-700 border-blue-200",
  ALERT_SET: "bg-blue-50 text-blue-700 border-blue-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  MONITORING: "bg-amber-50 text-amber-800 border-amber-200",
  HIGH: "bg-amber-50 text-amber-800 border-amber-200",
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  OPEN: "bg-rose-50 text-rose-700 border-rose-200",
  UNBOOKED: "bg-zinc-100 text-zinc-700 border-zinc-200",
  RESEARCHING: "bg-zinc-100 text-zinc-700 border-zinc-200",
  TODO: "bg-zinc-100 text-zinc-700 border-zinc-200",
  MEDIUM: "bg-zinc-100 text-zinc-700 border-zinc-200",
  LOW: "bg-zinc-50 text-zinc-600 border-zinc-200",
  SKIPPED: "bg-zinc-50 text-zinc-500 border-zinc-200",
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
  const style = PILL_STYLES[value] ?? "bg-zinc-100 text-zinc-700 border-zinc-200";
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
 * Minimalist elevated card container.
 */
export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200 bg-white transition-colors",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Consistent page header with optional right-hand controls.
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
    <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
