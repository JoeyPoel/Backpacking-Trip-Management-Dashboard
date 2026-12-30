"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { ItineraryDayStoryline } from "@/components/itinerary/ItineraryDayStoryline";
import { ItineraryPlanCompare } from "@/components/itinerary/ItineraryPlanCompare";
import { ItineraryStopCard } from "@/components/itinerary/ItineraryStopCard";
import { JourneyTimelineRibbon } from "@/components/ui/JourneyTimelineRibbon";
import { CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import { formatHumanRange, getCountryTheme } from "@/lib/destination-media";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;
type ViewMode = "stages" | "days" | "compare";

/**
 * Story-driven Master Itinerary (`/itinerary`) grouped into Country Stage Chapters,
 * connected vertical journey rail with destination photo cards & transit connectors,
 * dynamic day-by-day Storyline view, and dynamic plan comparison.
 */
export function ItineraryClient({
  data,
  initialStageSlug,
  initialCountry,
  initialStopSlug,
  initialView,
}: {
  data: ItineraryData;
  initialStageSlug?: string;
  initialCountry?: string;
  initialStopSlug?: string;
  initialView?: string;
}) {
  const router = useRouter();
  const initialStopRecord = initialStopSlug
    ? data.stops.find((s) => s.slug === initialStopSlug)
    : (data.stops[1] ?? data.stops[0]);

  const resolvedInitialStageId =
    (initialStageSlug
      ? data.stages.find((s) => s.slug === initialStageSlug)?.id
      : undefined) ??
    (initialCountry
      ? data.stages.find(
          (s) => s.countryCode.toUpperCase() === initialCountry.toUpperCase(),
        )?.id
      : undefined) ??
    "ALL";

  const [viewMode, setViewMode] = useState<ViewMode>(
    initialView === "days"
      ? "days"
      : initialView === "compare" && data.plans.length > 1
        ? "compare"
        : "stages",
  );
  const [stageFilter, setStageFilter] = useState<string>(resolvedInitialStageId);
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [expandedStopId, setExpandedStopId] = useState<string | null>(
    initialStopRecord?.id ?? data.stops[1]?.id ?? data.stops[0]?.id ?? null,
  );

  const isSea = data.activeTrip.slug === "sea-2027-solo";
  const isCore94 = isSea && data.activePlan?.slug === "master-100n";
  const primaryPlan = data.plans[0] ?? null;
  const secondaryPlan = data.plans[1] ?? null;

  const stopsById = useMemo(
    () => new Map(data.stops.map((s) => [s.id, s])),
    [data.stops],
  );

  const daysByStopId = useMemo(() => {
    const grouped = new Map<string, ItineraryData["days"]>();
    for (const day of data.days) {
      const list = grouped.get(day.stopId);
      if (list) list.push(day);
      else grouped.set(day.stopId, [day]);
    }
    return grouped;
  }, [data.days]);

  const stopTagsMap = useMemo(() => {
    const tags = new Map<string, Set<string>>();
    for (const stop of data.stops) {
      const stopDays = daysByStopId.get(stop.id) ?? [];
      const set = new Set<string>();
      for (const day of stopDays) {
        if (day.isTransitDay) set.add("TRANSIT");
        if (day.isBufferDay) set.add("RECOVERY");
        for (const act of day.activities) {
          set.add(act.category);
        }
      }
      tags.set(stop.id, set);
    }
    return tags;
  }, [data.stops, daysByStopId]);

  const optionalStops = useMemo(
    () => data.stops.filter((s) => s.isOptional),
    [data.stops],
  );

  const visibleStages = useMemo(
    () => data.stages.filter((st) => stageFilter === "ALL" || st.id === stageFilter),
    [data.stages, stageFilter],
  );

  const stopsByStageId = useMemo(() => {
    const grouped = new Map<string, ItineraryData["stops"]>();
    for (const stop of data.stops) {
      if (tagFilter !== "ALL" && !stopTagsMap.get(stop.id)?.has(tagFilter)) continue;
      const list = grouped.get(stop.stageId);
      if (list) list.push(stop);
      else grouped.set(stop.stageId, [stop]);
    }
    return grouped;
  }, [data.stops, tagFilter, stopTagsMap]);

  const filteredDays = useMemo(
    () =>
      data.days.filter((day) => {
        const stop = stopsById.get(day.stopId);
        if (stageFilter !== "ALL" && stop?.stageId !== stageFilter) return false;
        if (tagFilter === "TRANSIT" && !day.isTransitDay) return false;
        if (tagFilter === "RECOVERY" && !day.isBufferDay) return false;
        if (
          (tagFilter === "HIKE" || tagFilter === "PARTY" || tagFilter === "SIGHT") &&
          !day.activities.some((a) => a.category === tagFilter)
        ) {
          return false;
        }
        return true;
      }),
    [data.days, stopsById, stageFilter, tagFilter],
  );

  const ribbonStops = useMemo(
    () =>
      data.stops.map((s) => ({
        slug: s.slug,
        title: s.title,
        startDate: s.startDate,
        nights: s.nights,
        imageUrl: s.imageUrl,
        countryCode: s.stage.countryCode,
      })),
    [data.stops],
  );

  const ribbonDays = useMemo(
    () =>
      data.days.map((d) => ({
        dayNumber: d.dayNumber,
        date: d.date,
        stopSlug: stopsById.get(d.stopId)?.slug ?? "",
      })),
    [data.days, stopsById],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${data.activeTrip.title} — Itinerary`}
        subtitle={
          data.activePlan?.notes ??
          `${data.activeTrip.subtitle} · ${data.activePlan?.totalNights ?? data.stages.reduce((a, s) => a + s.nights, 0)} nights`
        }
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Link
              href="/pacing"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 hover:bg-stone-50"
            >
              <Clock className="h-3.5 w-3.5 text-amber-700" />
              Nights &amp; Travel
            </Link>
            <div className="grid flex-1 grid-cols-3 rounded-xl border border-stone-300 bg-white p-1 sm:flex sm:flex-none">
              {(
                [
                  { id: "stages" as const, label: "Journey" },
                  { id: "days" as const, label: `${data.days.length} Days` },
                  ...(primaryPlan && secondaryPlan
                    ? [
                        {
                          id: "compare" as const,
                          label: `${primaryPlan.totalNights}n vs ${secondaryPlan.totalNights}n`,
                        },
                      ]
                    : []),
                ]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-center text-xs font-semibold transition-colors ${
                    viewMode === tab.id
                      ? "bg-stone-900 text-white"
                      : "text-stone-700 hover:text-stone-950"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {viewMode !== "compare" ? (
        <JourneyTimelineRibbon
          tripSlug={data.activeTrip.slug}
          isCore94={isCore94}
          stages={data.stages}
          stops={ribbonStops}
          days={ribbonDays}
          dateWindowLabel={formatHumanRange(
            data.activePlan?.outboundDate ?? data.stages[0]?.entryDate ?? "",
            data.activePlan?.returnLandNlDate ??
              data.activePlan?.returnDepartDate ??
              data.stages[data.stages.length - 1]?.exitDate ??
              "",
          )}
        />
      ) : null}

      {viewMode !== "compare" ? (
        <div className="space-y-2.5 lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 lg:space-y-0">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {[
              {
                id: "ALL",
                label: `All ${data.stages.length} ${data.stages.length === 1 ? "Stage" : "Stages"}`,
              },
              ...data.stages.map((st) => ({
                id: st.id,
                label: `${st.name} (${st.nights}n)`,
              })),
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setStageFilter(c.id)}
                className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  stageFilter === c.id
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {[
              { id: "ALL", label: "All Tags" },
              { id: "HIKE", label: "Hikes" },
              { id: "PARTY", label: "Party" },
              { id: "SIGHT", label: "Temples / Culture" },
              { id: "TRANSIT", label: "Transit Days" },
              { id: "RECOVERY", label: "Buffer / Recovery" },
            ].map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setTagFilter(tag.id)}
                className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  tagFilter === tag.id
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {viewMode === "stages" ? (
        <div className="space-y-8">
          {visibleStages.map((stage) => {
            const theme = getCountryTheme(stage.countryCode, stage.name);
            const stageStops = stopsByStageId.get(stage.id) ?? [];
            if (stageStops.length === 0) return null;

            const used = stage.inclusiveCalendarDays;
            const limit = stage.visaLimitDays;
            const nights = stage.nights;

            return (
              <section key={stage.id} className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-950 text-white shadow-sm">
                  <Image
                    src={withBasePath(theme.image)}
                    alt={theme.name}
                    width={1280}
                    height={320}
                    className="h-40 w-full object-cover opacity-70 sm:h-44"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-stone-950/95 via-stone-950/70 to-stone-950/30" />
                  <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <CountryBadge countryCode={stage.countryCode} countryName={stage.name} />
                        <span className="font-mono text-xs font-medium text-stone-100">
                          {formatHumanRange(stage.entryDate, stage.exitDate)} · {nights} nights
                        </span>
                      </div>
                      <span className="rounded-md bg-stone-950/70 px-3 py-1 font-mono text-xs font-medium text-white backdrop-blur-md">
                        Visa: {used}/{limit}d (+{limit - used}d) · €{stage.dailyLivingRateEur}/n
                      </span>
                    </div>

                    <div>
                      <h2 className="font-serif text-2xl font-semibold tracking-tight text-white">
                        Stage {stage.orderIndex}: {stage.name}
                      </h2>
                      <p className="mt-1 line-clamp-1 text-sm text-stone-100">
                        {theme.subtitle} · {stage.arrivalCardName} ({stage.arrivalCardWindow})
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative space-y-3 pl-4 sm:pl-6">
                  <div
                    style={{ backgroundColor: theme.barHex }}
                    className="absolute bottom-6 left-1.5 top-4 w-0.5 rounded-full opacity-35 sm:left-2.5"
                  />

                  {stageStops.map((stop, idx) => (
                    <ItineraryStopCard
                      key={stop.id}
                      stop={stop}
                      stageCountryCode={stage.countryCode}
                      stopDays={daysByStopId.get(stop.id) ?? []}
                      expanded={expandedStopId === stop.id}
                      showTransitConnector={idx < stageStops.length - 1}
                      onToggleExpand={() =>
                        setExpandedStopId(expandedStopId === stop.id ? null : stop.id)
                      }
                      onMutated={() => router.refresh()}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}

      {viewMode === "days" ? (
        <ItineraryDayStoryline days={filteredDays} stopsById={stopsById} />
      ) : null}

      {viewMode === "compare" && primaryPlan && secondaryPlan ? (
        <ItineraryPlanCompare
          primaryPlan={primaryPlan}
          secondaryPlan={secondaryPlan}
          optionalStops={optionalStops}
          stages={data.stages}
        />
      ) : null}
    </div>
  );
}
