"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bus,
  Clock,
  Moon,
  Plane,
  Ship,
  Train,
} from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { formatHumanDate, formatHumanRange, getCountryTheme } from "@/lib/destination-media";
import { formatDurationLabel, type PacingLegMode, type TravelLoadTier } from "@/lib/pacing";
import type { PacingData } from "@/server/services/pacing";
import { cn } from "@/lib/utils";

type ViewMode = "places" | "days";
type DayLoadFilter = "ALL" | "MOVE" | "HEAVY" | "OVERNIGHT" | "STAY";

const LOAD_STYLES: Record<
  TravelLoadTier,
  { label: string; badgeClass: string; barHex: string; dotClass: string }
> = {
  STAY: {
    label: "Stay (0h)",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    barHex: "#059669",
    dotClass: "bg-emerald-600",
  },
  LIGHT: {
    label: "Light",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    barHex: "#0284C7",
    dotClass: "bg-sky-600",
  },
  MODERATE: {
    label: "Moderate",
    badgeClass: "border-amber-300 bg-amber-100 text-amber-950",
    barHex: "#D97706",
    dotClass: "bg-amber-600",
  },
  HEAVY: {
    label: "Heavy (>6h)",
    badgeClass: "border-rose-300 bg-rose-100 text-rose-900",
    barHex: "#E11D48",
    dotClass: "bg-rose-600",
  },
  OVERNIGHT: {
    label: "Overnight",
    badgeClass: "border-indigo-300 bg-indigo-100 text-indigo-950",
    barHex: "#4F46E5",
    dotClass: "bg-indigo-600",
  },
};

const PACE_STYLES: Record<string, string> = {
  "Slow Base": "border-emerald-700 bg-emerald-700 text-white",
  Standard: "border-sky-700 bg-sky-700 text-white",
  "Quick Stop": "border-amber-400 bg-amber-200 text-stone-950",
  Buffer: "border-stone-400 bg-stone-200 text-stone-900",
  Overnight: "border-indigo-700 bg-indigo-700 text-white",
};

function ModeIcon({ mode, className }: { mode: PacingLegMode; className?: string }) {
  if (mode === "FLIGHT") return <Plane className={className} />;
  if (mode === "TRAIN") return <Train className={className} />;
  if (mode === "BOAT") return <Ship className={className} />;
  if (mode === "BUS") return <Bus className={className} />;
  return <Clock className={className} />;
}

/**
 * High-clarity Nights & Travel Pacing screen (`/pacing`) giving instant visual visibility into
 * how many nights are spent at each place and how many hours of travel/transit each day takes.
 */
export function PacingClient({ data }: { data: PacingData }) {
  const [viewMode, setViewMode] = useState<ViewMode>("places");
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [dayLoadFilter, setDayLoadFilter] = useState<DayLoadFilter>("ALL");
  const [focusedDayNum, setFocusedDayNum] = useState<number | null>(null);
  const desktopRowRefs = useRef<Map<number, HTMLElement>>(new Map());
  const mobileRowRefs = useRef<Map<number, HTMLElement>>(new Map());

  const { summary } = data;
  const maxNightsInStop = useMemo(
    () => Math.max(4, ...data.stopRows.map((s) => s.nights)),
    [data.stopRows],
  );
  const maxDayHours = useMemo(
    () => Math.max(10, ...data.dayRows.map((d) => d.travelHours)),
    [data.dayRows],
  );

  const stageStopIds = useMemo(() => {
    if (stageFilter === "ALL") return null;
    return new Set(data.stopRows.filter((s) => s.stageId === stageFilter).map((s) => s.id));
  }, [data.stopRows, stageFilter]);

  const visibleStages = useMemo(
    () => data.stages.filter((st) => stageFilter === "ALL" || st.id === stageFilter),
    [data.stages, stageFilter],
  );

  const visibleDays = useMemo(
    () =>
      data.dayRows.filter((d) => {
        if (stageStopIds && !stageStopIds.has(d.stopId)) return false;
        if (dayLoadFilter === "MOVE") return d.isTransitDay;
        if (dayLoadFilter === "HEAVY") return d.travelLoad === "HEAVY";
        if (dayLoadFilter === "OVERNIGHT") return d.isOvernight;
        if (dayLoadFilter === "STAY") return d.travelLoad === "STAY";
        return true;
      }),
    [data.dayRows, stageStopIds, dayLoadFilter],
  );

  function jumpToHeavyDays(): void {
    setViewMode("days");
    setStageFilter("ALL");
    setDayLoadFilter("HEAVY");
  }

  function focusDay(dayNumber: number): void {
    setViewMode("days");
    setDayLoadFilter("ALL");
    setStageFilter("ALL");
    setFocusedDayNum(dayNumber);
    window.setTimeout(() => {
      const desktopTarget = desktopRowRefs.current.get(dayNumber);
      const mobileTarget = mobileRowRefs.current.get(dayNumber);
      const target =
        desktopTarget && desktopTarget.offsetParent !== null
          ? desktopTarget
          : (mobileTarget ?? desktopTarget);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 50);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nights & Travel Pacing"
        subtitle={`${summary.totalNights} nights across ${summary.totalStops} stops · See how long you stay at each place and how much transit each day takes.`}
        actions={
          <div className="grid w-full grid-cols-2 rounded-xl border border-stone-300 bg-white p-1 sm:flex sm:w-auto">
            <button
              type="button"
              onClick={() => setViewMode("places")}
              className={cn(
                "min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "places"
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:text-stone-950",
              )}
            >
              Places &amp; Nights ({summary.totalStops})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("days")}
              className={cn(
                "min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "days"
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:text-stone-950",
              )}
            >
              Day-by-Day Travel ({data.dayRows.length}d)
            </button>
          </div>
        }
      />

      {/* 4 High-Contrast Pacing KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-l-4 border-l-emerald-700 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Nights &amp; Places
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {summary.totalNights}n · {summary.totalStops}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            Avg {summary.avgNightsPerStop}n/stop · {summary.slowStopCount} slow (3n+),{" "}
            {summary.standardStopCount} std (2n), {summary.quickStopCount} quick (1n)
          </p>
        </Card>

        <Card className="border-l-4 border-l-sky-700 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Stay vs. Move Days
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {summary.stayDaysCount} stay · {summary.transitDaysCount} move
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            {Math.round((summary.stayDaysCount / Math.max(1, data.dayRows.length)) * 100)}% zero-transit
            days to actually explore
          </p>
        </Card>

        <Card className="border-l-4 border-l-amber-600 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Daytime Travel Load
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatDurationLabel(summary.totalDaytimeTravelHours)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            Avg {formatDurationLabel(summary.avgHoursPerTransitDay)} / move day · +
            {summary.overnightCount} overnight legs
          </p>
        </Card>

        <button type="button" onClick={jumpToHeavyDays} className="group text-left">
          <Card className="h-full border-l-4 border-l-rose-600 p-5 transition-all group-hover:border-stone-400">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Heavy Travel (&gt;6h)
              </p>
              <span className="text-xs font-semibold text-rose-700 group-hover:underline">
                View →
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
              {summary.heavyDaysCount} {summary.heavyDaysCount === 1 ? "day" : "days"}
            </p>
            <p className="mt-1 truncate text-xs font-medium text-stone-700">
              {summary.maxDay
                ? `Peak: D${summary.maxDay.dayNumber} (${summary.maxDay.label}) · ${summary.maxDay.stopTitle.replace(/^\d+[a-z]?\.\s*/, "")}`
                : "No extreme daytime legs"}
            </p>
          </Card>
        </button>
      </div>

      {/* Always-Visible Travel Load Strip */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-base font-semibold text-stone-950">
              {data.dayRows.length}-Day Travel Load Strip
            </h2>
            <p className="text-xs text-stone-600">
              Click any day bar to jump straight to that day&apos;s transit details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-stone-700">
            {(["STAY", "LIGHT", "MODERATE", "HEAVY", "OVERNIGHT"] as TravelLoadTier[]).map(
              (tier) => (
                <span key={tier} className="inline-flex items-center gap-1">
                  <span className={cn("h-2.5 w-2.5 rounded-sm", LOAD_STYLES[tier].dotClass)} />
                  {LOAD_STYLES[tier].label}
                </span>
              ),
            )}
          </div>
        </div>

        <div className="mt-3 flex h-24 items-end gap-1 overflow-x-auto pb-2">
          {data.dayRows.map((d) => {
            const style = LOAD_STYLES[d.travelLoad];
            const heightPct =
              d.travelLoad === "STAY"
                ? 12
                : Math.max(24, Math.min(100, Math.round((d.travelHours / maxDayHours) * 100)));
            const isFocused = focusedDayNum === d.dayNumber;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => focusDay(d.dayNumber)}
                title={`Day ${d.dayNumber} (${formatHumanDate(d.date)}) · ${d.stopTitle} · ${d.travelDurationLabel}`}
                className={cn(
                  "flex h-full w-2.5 shrink-0 flex-col items-center justify-end rounded-t transition-opacity hover:opacity-80",
                  isFocused && "ring-2 ring-stone-950 ring-offset-1",
                )}
              >
                <span
                  style={{ height: `${heightPct}%`, backgroundColor: style.barHex }}
                  className="w-full rounded-t-sm"
                />
              </button>
            );
          })}
        </div>
      </Card>

      {/* Stage Filter Strip */}
      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
        <button
          type="button"
          onClick={() => setStageFilter("ALL")}
          className={cn(
            "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
            stageFilter === "ALL"
              ? "border-stone-900 bg-stone-900 text-white"
              : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
          )}
        >
          All {data.stages.length} Stages ({summary.totalNights}n)
        </button>
        {data.stages.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setStageFilter(st.id)}
            className={cn(
              "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
              stageFilter === st.id
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
            )}
          >
            {st.name} ({st.nights}n)
          </button>
        ))}
      </div>

      {/* Mode 1: Places & Nights */}
      {viewMode === "places" ? (
        <div className="space-y-6">
          {visibleStages.map((stage) => {
            const theme = getCountryTheme(stage.countryCode, stage.name);
            const stageStops = data.stopRows.filter((s) => s.stageId === stage.id);
            const stageHours = stageStops.reduce((acc, s) => acc + s.totalTransitHours, 0);

            return (
              <Card key={stage.id} className="overflow-hidden">
                <div
                  style={{ borderLeftColor: theme.barHex }}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 border-l-4 bg-stone-100/90 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <CountryBadge countryCode={stage.countryCode} countryName={stage.name} />
                    <h2 className="font-serif text-base font-semibold text-stone-950">
                      Stage {stage.orderIndex}: {stage.name}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold text-stone-700">
                    <span>{formatHumanRange(stage.entryDate, stage.exitDate)}</span>
                    <span className="rounded-md bg-stone-900 px-2 py-0.5 text-white">
                      {stage.nights}n
                    </span>
                    <span className="rounded-md border border-stone-300 bg-white px-2 py-0.5 text-stone-800">
                      {formatDurationLabel(stageHours)} transit
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-stone-200">
                  {stageStops.map((stop) => {
                    const paceBadge = PACE_STYLES[stop.paceLabel] ?? PACE_STYLES.Standard;
                    const blocks = Array.from({ length: stop.nights }, (_, i) => i);
                    return (
                      <div
                        key={stop.id}
                        className="flex flex-col gap-3 p-4 hover:bg-stone-50/70 md:flex-row md:items-center md:justify-between"
                      >
                        {/* Left: Night Count Badge + Stop Info */}
                        <div className="flex min-w-0 flex-1 items-start gap-3.5">
                          <div
                            style={{ backgroundColor: theme.barHex }}
                            className="flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-white shadow-sm"
                          >
                            <span className="font-mono text-lg font-bold leading-none">
                              {stop.nights}
                            </span>
                            <span className="font-mono text-[10px] font-medium uppercase opacity-90">
                              {stop.nights === 1 ? "night" : "nights"}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/itinerary?stop=${stop.slug}`}
                                className="font-serif text-base font-semibold text-stone-950 hover:underline"
                              >
                                {stop.title}
                              </Link>
                              <span
                                className={cn(
                                  "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                                  paceBadge,
                                )}
                              >
                                {stop.paceLabel}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-xs text-stone-600">
                              {formatHumanRange(stop.startDate, stop.endDate)} ·{" "}
                              {stop.stayDaysCount} stay / {stop.transitDaysCount} move
                            </p>

                            {/* Proportional Night Block Meter */}
                            <div className="mt-2 flex items-center gap-1" aria-label={`${stop.nights} nights`}>
                              {blocks.map((b) => (
                                <span
                                  key={b}
                                  style={{ backgroundColor: theme.dotHex }}
                                  className="h-2.5 w-7 rounded-sm"
                                />
                              ))}
                              {Array.from({ length: Math.max(0, maxNightsInStop - stop.nights) }).map(
                                (_, emptyIdx) => (
                                  <span
                                    key={`e-${emptyIdx}`}
                                    className="h-2.5 w-7 rounded-sm bg-stone-200/70"
                                  />
                                ),
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Outbound / Next Transit Pill */}
                        <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">
                          {stop.nextLeg ? (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold",
                                stop.nextLeg.isOvernight
                                  ? "border-indigo-300 bg-indigo-50 text-indigo-950"
                                  : stop.nextLeg.hours > 6
                                    ? "border-rose-300 bg-rose-50 text-rose-900"
                                    : stop.nextLeg.hours > 3
                                      ? "border-amber-300 bg-amber-50 text-amber-950"
                                      : "border-stone-300 bg-white text-stone-900",
                              )}
                            >
                              <ModeIcon mode={stop.nextLeg.mode} className="h-3.5 w-3.5 shrink-0" />
                              <span className="max-w-[200px] truncate">{stop.nextLeg.title}</span>
                              <span className="rounded bg-stone-900/10 px-1.5 py-0.5 font-mono text-[11px]">
                                {stop.nextLeg.label}
                              </span>
                            </span>
                          ) : (
                            <span className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-600">
                              No outbound leg logged
                            </span>
                          )}

                          <Link
                            href={`/itinerary?stop=${stop.slug}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                            title={`Open ${stop.title} in itinerary`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* Mode 2: Day-by-Day Travel */}
      {viewMode === "days" ? (
        <div className="space-y-4">
          {/* Load Filter Chips */}
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {(
              [
                ["ALL", `All (${data.dayRows.length})`],
                ["MOVE", `Move Days (${summary.transitDaysCount})`],
                ["HEAVY", `Heavy >6h (${summary.heavyDaysCount})`],
                ["OVERNIGHT", `Overnight (${summary.overnightCount})`],
                ["STAY", `Stay 0h (${summary.stayDaysCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDayLoadFilter(key)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                  dayLoadFilter === key
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-2.5 md:hidden">
            {visibleDays.map((d) => {
              const loadMeta = LOAD_STYLES[d.travelLoad];
              const pct =
                d.travelHours > 0
                  ? Math.max(8, Math.min(100, Math.round((d.travelHours / maxDayHours) * 100)))
                  : 0;
              return (
                <div
                  key={`mob-${d.id}`}
                  ref={(el) => {
                    if (el) mobileRowRefs.current.set(d.dayNumber, el);
                  }}
                >
                  <Card
                    className={cn(
                      "space-y-2 border-l-4 p-3.5",
                      focusedDayNum === d.dayNumber && "ring-2 ring-stone-900",
                    )}
                    style={{ borderLeftColor: loadMeta.barHex }}
                  >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-stone-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                          D{d.dayNumber}
                        </span>
                        <span className="font-mono text-xs font-semibold text-stone-800">
                          {d.dayOfWeek}, {formatHumanDate(d.date)}
                        </span>
                        <CountryBadge countryCode={d.countryCode} />
                      </div>
                      <p className="mt-1 font-serif text-sm font-semibold text-stone-950">
                        {d.stopTitle}
                      </p>
                      <p className="text-xs text-stone-600">{d.nightLabel}</p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-md border px-2 py-0.5 font-mono text-xs font-semibold",
                        loadMeta.badgeClass,
                      )}
                    >
                      {d.travelDurationLabel}
                    </span>
                  </div>

                  {pct > 0 ? (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: loadMeta.barHex }}
                        className="h-full rounded-full"
                      />
                    </div>
                  ) : null}

                  {d.legs.length > 0 ? (
                    <div className="space-y-1">
                      {d.legs.map((leg) => (
                        <div
                          key={leg.id}
                          className="flex items-center gap-1.5 text-xs text-stone-700"
                        >
                          <ModeIcon mode={leg.mode} className="h-3.5 w-3.5 shrink-0 text-stone-600" />
                          <span className="truncate font-medium">{leg.title}</span>
                          {leg.hours > 0 ? (
                            <span className="ml-auto shrink-0 font-mono text-[11px] font-semibold text-stone-900">
                              {formatDurationLabel(leg.hours)}
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}
                  </Card>
                </div>
              );
            })}
          </div>

          {/* Desktop High-Clarity Table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-300 bg-stone-200/80 font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-950">
                  <tr>
                    <th className="px-4 py-3">Day &amp; Date</th>
                    <th className="px-4 py-3">Place &amp; Night</th>
                    <th className="w-60 px-4 py-3">Travel Time</th>
                    <th className="px-4 py-3">Transport Legs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {visibleDays.map((d) => {
                    const loadMeta = LOAD_STYLES[d.travelLoad];
                    const pct =
                      d.travelHours > 0
                        ? Math.max(6, Math.min(100, Math.round((d.travelHours / maxDayHours) * 100)))
                        : 0;
                    return (
                      <tr
                        key={d.id}
                        ref={(el) => {
                          if (el) desktopRowRefs.current.set(d.dayNumber, el);
                        }}
                        className={cn(
                          "even:bg-stone-50/70",
                          focusedDayNum === d.dayNumber && "bg-amber-50 ring-2 ring-inset ring-amber-500",
                        )}
                      >
                        <td className="whitespace-nowrap px-4 py-3 align-top">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-stone-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                              D{d.dayNumber}
                            </span>
                            <span className="font-mono font-semibold text-stone-900">
                              {d.dayOfWeek}, {formatHumanDate(d.date)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex items-center gap-2">
                            <CountryBadge countryCode={d.countryCode} />
                            <Link
                              href={`/itinerary?stop=${d.stopSlug}`}
                              className="font-semibold text-stone-950 hover:underline"
                            >
                              {d.stopTitle}
                            </Link>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-stone-600">
                            {d.nightLabel}
                            {d.isBufferDay ? " · Buffer" : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold",
                                loadMeta.badgeClass,
                              )}
                            >
                              {d.isOvernight ? <Moon className="h-3 w-3" /> : null}
                              {d.travelDurationLabel}
                            </span>
                          </div>
                          {pct > 0 ? (
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-200">
                              <div
                                style={{ width: `${pct}%`, backgroundColor: loadMeta.barHex }}
                                className="h-full rounded-full"
                              />
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {d.legs.length > 0 ? (
                            <div className="space-y-1">
                              {d.legs.map((leg) => (
                                <div key={leg.id} className="flex items-center gap-1.5 text-stone-800">
                                  <ModeIcon
                                    mode={leg.mode}
                                    className="h-3.5 w-3.5 shrink-0 text-stone-600"
                                  />
                                  <span className="font-medium">{leg.title}</span>
                                  <span className="text-stone-500">· {leg.scheduleLabel}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-stone-500">Full day on the ground</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
