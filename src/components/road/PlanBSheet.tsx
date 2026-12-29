"use client";

import { AlertTriangle, ExternalLink, Landmark, ShieldAlert, X } from "lucide-react";
import type { RoadModeData } from "@/server/services/road";

/**
 * Bottom-sheet Plan B, ATM, Visa & Emergency Cheat-Sheet filtered to the traveler's current country.
 */
export function PlanBSheet({
  isOpen,
  stage,
  risks,
  onClose,
}: {
  isOpen: boolean;
  stage: RoadModeData["stages"][number] | null;
  risks: RoadModeData["risks"];
  onClose: () => void;
}) {
  if (!isOpen) return null;

  const countryRisks = stage
    ? risks.filter((r) => !r.countryCode || r.countryCode === stage.countryCode)
    : risks;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-stone-300 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-700" />
            <h2 className="font-serif text-lg font-semibold text-stone-950">
              Plan B &amp; Essentials{stage ? ` · ${stage.countryCode}` : ""}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100"
            aria-label="Close Plan B sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {stage ? (
            <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                    Border &amp; Visa
                  </p>
                  <p className="text-sm font-bold text-stone-950">{stage.arrivalCardName}</p>
                  <p className="text-xs text-stone-700">
                    {stage.inclusiveCalendarDays}/{stage.visaLimitDays} days · {stage.arrivalCardWindow}
                  </p>
                </div>
                <a
                  href={stage.arrivalCardUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-stone-900 px-3 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  Portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="border-t border-stone-200 pt-2.5">
                <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  <Landmark className="h-3.5 w-3.5" /> ATM &amp; Cash Rules
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-800">{stage.atmRules}</p>
              </div>

              <div className="border-t border-stone-200 pt-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                  Local Caveats
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-800">{stage.criticalCaveats}</p>
              </div>
            </div>
          ) : null}

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Active Risks &amp; Backup Plan Bs ({countryRisks.length})
            </h3>
            {countryRisks.map((r) => (
              <div
                key={r.id}
                className="space-y-1.5 rounded-2xl border border-stone-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-stone-950">{r.title}</p>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                      r.severity === "CRITICAL"
                        ? "bg-rose-700 text-white"
                        : r.severity === "HIGH"
                          ? "bg-amber-400 text-stone-950"
                          : "bg-stone-200 text-stone-900"
                    }`}
                  >
                    {r.severity}
                  </span>
                </div>
                <p className="text-xs text-stone-600">
                  {r.affectedDates} · {r.affectedStops}
                </p>
                <p className="inline-flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-950">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>
                    <strong>Plan B:</strong> {r.planBAction}
                    {r.planBDeltaEur !== 0 ? ` (${r.planBDeltaEur > 0 ? "+" : ""}€${r.planBDeltaEur})` : ""}
                  </span>
                </p>
                {r.liveCheckUrl ? (
                  <a
                    href={r.liveCheckUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:underline"
                  >
                    Live status check <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>

          <a
            href="https://www.nederlandwereldwijd.nl/reisadvies"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-semibold text-stone-900 hover:bg-stone-100"
          >
            NederlandWereldwijd Travel Advisory <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
