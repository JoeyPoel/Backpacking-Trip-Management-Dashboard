"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import { formatHumanDate, formatHumanRange, getCountryTheme, getStopMedia } from "@/lib/destination-media";
import { cn } from "@/lib/utils";

export interface JourneyMilestone {
  dayNumber: number;
  dateLabel: string;
  title: string;
  stopSlug: string;
  countryCode: string;
  image: string;
}

export interface RibbonStageInput {
  id?: string;
  slug?: string;
  countryCode: string;
  name: string;
  nights: number;
  entryDate: string;
  exitDate: string;
}

export interface RibbonStopInput {
  slug: string;
  title: string;
  startDate: string;
  nights: number;
  imageUrl?: string | null;
  countryCode: string;
}

export interface RibbonDayInput {
  dayNumber: number;
  date: string;
  stopSlug: string;
}

const SEA_MILESTONES_100: JourneyMilestone[] = [
  { dayNumber: 1, dateLabel: "Jul 5", title: "Depart NL", stopSlug: "bangkok", countryCode: "TH", image: "/images/destinations/bangkok.webp" },
  { dayNumber: 7, dateLabel: "Jul 11", title: "Khao Sok", stopSlug: "khao-sok", countryCode: "TH", image: "/images/destinations/taman-negara.webp" },
  { dayNumber: 16, dateLabel: "Jul 20", title: "Full Moon", stopSlug: "koh-phangan", countryCode: "TH", image: "/images/destinations/thai-islands.webp" },
  { dayNumber: 21, dateLabel: "Jul 25", title: "Railay & Phi Phi", stopSlug: "tonsai-railay", countryCode: "TH", image: "/images/destinations/perhentian.webp" },
  { dayNumber: 25, dateLabel: "Jul 29", title: "Singapore", stopSlug: "singapore", countryCode: "SG", image: "/images/destinations/singapore.webp" },
  { dayNumber: 30, dateLabel: "Aug 3", title: "Borobudur", stopSlug: "yogyakarta", countryCode: "ID", image: "/images/activities/grand-palace.webp" },
  { dayNumber: 33, dateLabel: "Aug 6", title: "Mt. Bromo", stopSlug: "mount-bromo", countryCode: "ID", image: "/images/destinations/java-bromo.webp" },
  { dayNumber: 47, dateLabel: "Aug 20", title: "Rinjani 3D2N", stopSlug: "mount-rinjani", countryCode: "ID", image: "/images/destinations/komodo-rinjani.webp" },
  { dayNumber: 51, dateLabel: "Aug 24", title: "Komodo 4D3N", stopSlug: "komodo-liveaboard", countryCode: "ID", image: "/images/destinations/perhentian.webp" },
  { dayNumber: 57, dateLabel: "Aug 30", title: "Angkor Wat", stopSlug: "siem-reap", countryCode: "KH", image: "/images/destinations/bangkok.webp" },
  { dayNumber: 78, dateLabel: "Sep 20", title: "Ha Giang", stopSlug: "ha-giang-loop", countryCode: "VN", image: "/images/destinations/chiang-mai.webp" },
  { dayNumber: 83, dateLabel: "Sep 25", title: "Luang Prabang", stopSlug: "luang-prabang-1", countryCode: "LA", image: "/images/destinations/taman-negara.webp" },
  { dayNumber: 102, dateLabel: "Oct 14", title: "Fly Home", stopSlug: "bangkok-finale", countryCode: "TH", image: "/images/destinations/bangkok.webp" },
];

function buildDynamicMilestones(
  stops: RibbonStopInput[],
  days: RibbonDayInput[],
): JourneyMilestone[] {
  const nonZeroStops = stops.filter((s) => s.nights > 0);
  const pool = nonZeroStops.length > 0 ? nonZeroStops : stops;
  const maxItems = Math.min(10, pool.length);
  const selected: RibbonStopInput[] = [];

  if (pool.length <= maxItems) {
    selected.push(...pool);
  } else {
    for (let i = 0; i < maxItems; i += 1) {
      const idx = Math.round((i * (pool.length - 1)) / (maxItems - 1));
      const candidate = pool[idx];
      if (candidate && !selected.some((s) => s.slug === candidate.slug)) {
        selected.push(candidate);
      }
    }
  }

  return selected.map((stop) => {
    const matchingDay = days.find((d) => d.stopSlug === stop.slug) ?? days[0];
    const media = getStopMedia(stop.slug, stop.countryCode, stop.imageUrl);
    return {
      dayNumber: matchingDay?.dayNumber ?? 1,
      dateLabel: formatHumanDate(stop.startDate),
      title: stop.title,
      stopSlug: stop.slug,
      countryCode: stop.countryCode,
      image: media.image,
    };
  });
}

/**
 * Dynamic visual journey ribbon supporting the SEA 2027 100n 6-country Andaman plan AND any AI-imported tour.
 */
export function JourneyTimelineRibbon({
  tripSlug = "sea-2027-solo",
  stages: customStages,
  stops: customStops,
  days: customDays,
  dateWindowLabel,
  activeDayNumber,
  onSelectDay,
}: {
  tripSlug?: string;
  isCore94?: boolean;
  stages?: RibbonStageInput[];
  stops?: RibbonStopInput[];
  days?: RibbonDayInput[];
  dateWindowLabel?: string;
  activeDayNumber?: number;
  onSelectDay?: (dayNumber: number) => void;
}) {
  const isSea = tripSlug === "sea-2027-solo";
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback((): void => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState, tripSlug, customStops?.length]);

  function scrollRail(direction: -1 | 1): void {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 320, behavior: "smooth" });
  }

  const stages: RibbonStageInput[] =
    customStages && customStages.length > 0
      ? customStages
      : [
          { countryCode: "TH", name: "Thailand South", nights: 23, entryDate: "2027-07-06", exitDate: "2027-07-29" },
          { countryCode: "SG", name: "Singapore", nights: 3, entryDate: "2027-07-29", exitDate: "2027-08-01" },
          { countryCode: "ID", name: "Indonesia", nights: 28, entryDate: "2027-08-01", exitDate: "2027-08-29" },
          { countryCode: "SG", name: "SG Transit", nights: 1, entryDate: "2027-08-29", exitDate: "2027-08-30" },
          { countryCode: "KH", name: "Cambodia", nights: 5, entryDate: "2027-08-30", exitDate: "2027-09-04" },
          { countryCode: "VN", name: "Vietnam", nights: 21, entryDate: "2027-09-04", exitDate: "2027-09-25" },
          { countryCode: "LA", name: "Laos", nights: 6, entryDate: "2027-09-25", exitDate: "2027-10-01" },
          { countryCode: "TH", name: "Thailand North", nights: 13, entryDate: "2027-10-01", exitDate: "2027-10-14" },
        ];

  const totalNights = stages.reduce((acc, s) => acc + s.nights, 0) || 1;
  const milestones = isSea
    ? SEA_MILESTONES_100
    : buildDynamicMilestones(customStops ?? [], customDays ?? []);

  const firstEntry = stages[0]?.entryDate;
  const lastExit = stages[stages.length - 1]?.exitDate;
  const fallbackWindow =
    firstEntry && lastExit
      ? `${formatHumanRange(firstEntry, lastExit)} (${totalNights}n)`
      : `${totalNights} nights`;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_1px_3px_rgba(28,25,23,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-semibold text-stone-950">
            The {totalNights}-Night Arc at a Glance
          </h2>
          <p className="mt-0.5 text-sm text-stone-600">
            Click any country segment or milestone card to jump directly
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 font-mono text-xs font-medium text-stone-700">
            {dateWindowLabel ?? (isSea ? "Jul 5 – Oct 14 (100n)" : fallbackWindow)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              disabled={!canScrollLeft}
              aria-label="Scroll milestones left"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-800 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              disabled={!canScrollRight}
              aria-label="Scroll milestones right"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-800 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Proportional Multi-Country Bar */}
      <div className="mt-4 flex h-10 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        {stages.map((s) => {
          const theme = getCountryTheme(s.countryCode, s.name);
          const pct = (s.nights / totalNights) * 100;
          const href = s.slug
            ? `/itinerary?stage=${s.slug}`
            : `/itinerary?country=${s.countryCode}`;
          return (
            <Link
              key={s.id ?? `${s.countryCode}-${s.entryDate}`}
              href={href}
              style={{
                width: `${pct}%`,
                minWidth: pct < 6 ? "58px" : undefined,
                backgroundColor: theme.barHex,
              }}
              className="group relative flex items-center justify-center px-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              title={`${theme.name}: ${s.nights} nights (${formatHumanRange(s.entryDate, s.exitDate)})`}
            >
              <span className="truncate drop-shadow-sm">
                {pct < 9 ? `${s.countryCode} ${s.nights}n` : `${theme.name} ${s.nights}n`}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Signature Milestone Thumbnails — Visible Scrollbar + Arrow Controls */}
      <div className="relative mt-4">
        <div
          ref={railRef}
          onScroll={updateScrollState}
          className="flex snap-x gap-3 overflow-x-auto pb-2.5"
        >
          {milestones.map((m) => {
            const theme = getCountryTheme(m.countryCode);
            const isSelected = activeDayNumber === m.dayNumber;

            const cardInner = (
              <div
                className={cn(
                  "group flex w-32 shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-stone-50 text-left transition-all hover:-translate-y-0.5 hover:border-stone-400 hover:bg-white",
                  isSelected ? "border-amber-600 bg-white ring-2 ring-amber-500" : "border-stone-300",
                )}
              >
                <div className="relative h-16 w-full overflow-hidden bg-stone-200">
                  <Image
                    src={withBasePath(m.image)}
                    alt={m.title}
                    width={256}
                    height={128}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    style={{ backgroundColor: theme.dotHex }}
                    className="absolute left-2 top-2 h-2.5 w-2.5 rounded-full ring-2 ring-white"
                  />
                  <span className="absolute bottom-1.5 right-1.5 rounded bg-stone-950/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white">
                    D{m.dayNumber}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="font-mono text-xs font-medium text-stone-600">{m.dateLabel}</p>
                  <p className="mt-0.5 truncate text-[13px] font-semibold text-stone-900">{m.title}</p>
                </div>
              </div>
            );

            if (onSelectDay) {
              return (
                <button
                  key={`${m.stopSlug}-${m.dayNumber}`}
                  type="button"
                  onClick={() => onSelectDay(m.dayNumber)}
                >
                  {cardInner}
                </button>
              );
            }

            return (
              <Link key={`${m.stopSlug}-${m.dayNumber}`} href={`/itinerary?stop=${m.stopSlug}`}>
                {cardInner}
              </Link>
            );
          })}
        </div>
        {canScrollLeft ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />
        ) : null}
        {canScrollRight ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
        ) : null}
      </div>
    </div>
  );
}
