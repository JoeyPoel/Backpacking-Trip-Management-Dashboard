"use client";

import { Card } from "@/components/ui/Primitives";
import { formatHumanRange } from "@/lib/destination-media";
import { formatEur } from "@/lib/fx";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;

/**
 * Dynamic comparison table contrasting two saved `TripPlan` variants (e.g., 100n vs 94n).
 */
export function ItineraryPlanCompare({
  primaryPlan,
  secondaryPlan,
  optionalStops,
  stages,
}: {
  primaryPlan: ItineraryData["plans"][number];
  secondaryPlan: ItineraryData["plans"][number];
  optionalStops: ItineraryData["stops"];
  stages: ItineraryData["stages"];
}) {
  const optionalNights = optionalStops.reduce((acc, s) => acc + s.nights, 0);

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-stone-200 bg-stone-50 px-5 py-4">
        <h2 className="font-serif text-lg font-semibold text-stone-950">
          {primaryPlan.name} vs. {secondaryPlan.name}
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          {Math.abs(primaryPlan.totalNights - secondaryPlan.totalNights)}-night difference across
          optional route modules (
          {optionalStops.length > 0
            ? optionalStops.map((s) => s.title).join(", ")
            : "alternate duration"}
          ).
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-100/90 text-xs font-semibold uppercase tracking-wider text-stone-700">
            <tr>
              <th className="px-4 py-3.5">Dimension</th>
              <th className="px-4 py-3.5">
                <span className="inline-flex items-center gap-2">
                  {primaryPlan.name}
                  {primaryPlan.isActive ? (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold normal-case text-emerald-800">
                      Active
                    </span>
                  ) : null}
                </span>
              </th>
              <th className="px-4 py-3.5">
                <span className="inline-flex items-center gap-2">
                  {secondaryPlan.name}
                  {secondaryPlan.isActive ? (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold normal-case text-emerald-800">
                      Active
                    </span>
                  ) : null}
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200/80">
            <tr>
              <td className="px-4 py-3.5 font-medium text-stone-900">Dates &amp; Total Nights</td>
              <td className="px-4 py-3.5 font-mono text-stone-800">
                {formatHumanRange(primaryPlan.outboundDate, primaryPlan.returnDepartDate)} (
                {primaryPlan.totalNights}n on ground · {primaryPlan.totalDaysDoorToDoor}d door-to-door)
              </td>
              <td className="px-4 py-3.5 font-mono text-stone-800">
                {formatHumanRange(secondaryPlan.outboundDate, secondaryPlan.returnDepartDate)} (
                {secondaryPlan.totalNights}n on ground · {secondaryPlan.totalDaysDoorToDoor}d door-to-door)
              </td>
            </tr>
            <tr>
              <td className="px-4 py-3.5 font-medium text-stone-900">Visa &amp; Entry Strategy</td>
              <td className="px-4 py-3.5 text-stone-700">{primaryPlan.indonesiaVisaType}</td>
              <td className="px-4 py-3.5 text-stone-700">{secondaryPlan.indonesiaVisaType}</td>
            </tr>
            <tr>
              <td className="px-4 py-3.5 font-medium text-stone-900">
                {optionalStops.length > 0 ? "Optional Stops" : "Country Breakdown"}
              </td>
              <td className="px-4 py-3.5 text-stone-700">
                {optionalStops.length > 0
                  ? `${optionalStops.map((s) => `${s.title} (${s.nights}n)`).join(", ")} — Included (+${optionalNights}n)`
                  : stages.map((st) => `${st.name} (${st.nights}n)`).join(" · ")}
              </td>
              <td className="px-4 py-3.5 text-stone-700">
                {optionalStops.length > 0
                  ? `Skipped (+${optionalNights} flex nights available)`
                  : `${secondaryPlan.totalNights}n adjusted duration`}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-3.5 font-medium text-stone-900">Base Budget &amp; Reserve</td>
              <td className="px-4 py-3.5 font-mono font-semibold text-stone-900">
                {formatEur(primaryPlan.baseBudgetEur)}
                {primaryPlan.reserveEur > 0
                  ? ` (+${formatEur(primaryPlan.reserveEur)} reserve)`
                  : ""}
              </td>
              <td className="px-4 py-3.5 font-mono font-semibold text-emerald-800">
                {formatEur(secondaryPlan.baseBudgetEur)}
                {secondaryPlan.reserveEur > 0
                  ? ` (+${formatEur(secondaryPlan.reserveEur)} reserve)`
                  : ""}
                {primaryPlan.baseBudgetEur !== secondaryPlan.baseBudgetEur
                  ? ` · Δ ${formatEur(Math.abs(primaryPlan.baseBudgetEur - secondaryPlan.baseBudgetEur))}`
                  : ""}
              </td>
            </tr>
            <tr>
              <td className="px-4 py-3.5 font-medium text-stone-900">Plan Notes</td>
              <td className="px-4 py-3.5 text-stone-700">
                {primaryPlan.notes ?? primaryPlan.description}
              </td>
              <td className="px-4 py-3.5 text-stone-700">
                {secondaryPlan.notes ?? secondaryPlan.description}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}
