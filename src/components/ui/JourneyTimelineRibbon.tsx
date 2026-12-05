"use client";

import Image from "next/image";
import Link from "next/link";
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

const SEA_MILESTONES_77: JourneyMilestone[] = [
  { dayNumber: 1, dateLabel: "Jul 5", title: "Depart NL", stopSlug: "outbound-flight", countryCode: "TH", image: "/images/destinations/bangkok.png" },
  { dayNumber: 5, dateLabel: "Jul 9", title: "Sleeper #9", stopSlug: "srt-sleeper-9", countryCode: "TH", image: "/images/activities/sleeper-train.png" },
  { dayNumber: 16, dateLabel: "Jul 20", title: "Full Moon", stopSlug: "koh-phangan", countryCode: "TH", image: "/images/destinations/thai-islands.png" },
  { dayNumber: 28, dateLabel: "Aug 1", title: "PADI Course", stopSlug: "perhentian-kecil", countryCode: "MY", image: "/images/activities/scuba-diving.png" },
  { dayNumber: 34, dateLabel: "Aug 7", title: "Canopy Walk", stopSlug: "taman-negara", countryCode: "MY", image: "/images/destinations/taman-negara.png" },
  { dayNumber: 44, dateLabel: "Aug 17", title: "Singapore", stopSlug: "singapore", countryCode: "SG", image: "/images/destinations/singapore.png" },
  { dayNumber: 51, dateLabel: "Aug 24", title: "Mt. Bromo", stopSlug: "cemoro-lawang-bromo", countryCode: "ID", image: "/images/destinations/java-bromo.png" },
  { dayNumber: 68, dateLabel: "Sep 10", title: "Rinjani 3D2N", stopSlug: "mount-rinjani", countryCode: "ID", image: "/images/destinations/bali-ubud.png" },
  { dayNumber: 72, dateLabel: "Sep 14", title: "Komodo 4D3N", stopSlug: "komodo-liveaboard", countryCode: "ID", image: "/images/destinations/komodo-rinjani.png" },
  { dayNumber: 79, dateLabel: "Sep 21", title: "Fly Home", stopSlug: "return-flight", countryCode: "ID", image: "/images/destinations/bali-ubud.png" },
];

const SEA_MILESTONES_73: JourneyMilestone[] = [
  ...SEA_MILESTONES_77.slice(0, 7),
  { dayNumber: 66, dateLabel: "Sep 8", title: "Rinjani 3D2N", stopSlug: "mount-rinjani", countryCode: "ID", image: "/images/destinations/bali-ubud.png" },
  { dayNumber: 69, dateLabel: "Sep 11", title: "Komodo Sat", stopSlug: "komodo-liveaboard", countryCode: "ID", image: "/images/destinations/komodo-rinjani.png" },
  { dayNumber: 75, dateLabel: "Sep 17", title: "Fly Home", stopSlug: "return-flight", countryCode: "ID", image: "/images/destinations/bali-ubud.png" },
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
 * Dynamic visual journey ribbon supporting both the SEA 2027 77n/73n plan AND any AI-imported tour.
 */
export function JourneyTimelineRibbon({
  tripSlug = "sea-2027-solo",
  is73 = false,
  stages: customStages,
  stops: customStops,
  days: customDays,
  dateWindowLabel,
  activeDayNumber,
  onSelectDay,
}: {
  tripSlug?: string;
  is73?: boolean;
  stages?: RibbonStageInput[];
  stops?: RibbonStopInput[];
  days?: RibbonDayInput[];
  dateWindowLabel?: string;
  activeDayNumber?: number;
  onSelectDay?: (dayNumber: number) => void;
}) {
  const isSea = tripSlug === "sea-2027-solo";

  const stages: RibbonStageInput[] =
    customStages && customStages.length > 0
      ? customStages.map((s) => ({
          ...s,
          nights: isSea && is73 && s.countryCode === "ID" ? 28 : s.nights,
        }))
      : [
          { countryCode: "TH", name: "Thailand", nights: 21, entryDate: "2027-07-06", exitDate: "2027-07-27" },
          { countryCode: "MY", name: "Malaysia", nights: 21, entryDate: "2027-07-27", exitDate: "2027-08-17" },
          { countryCode: "SG", name: "Singapore", nights: 3, entryDate: "2027-08-17", exitDate: "2027-08-20" },
          { countryCode: "ID", name: "Indonesia", nights: is73 ? 28 : 32, entryDate: "2027-08-20", exitDate: is73 ? "2027-09-17" : "2027-09-21" },
        ];

  const totalNights = stages.reduce((acc, s) => acc + s.nights, 0) || 1;
  const milestones = isSea
    ? is73
      ? SEA_MILESTONES_73
      : SEA_MILESTONES_77
    : buildDynamicMilestones(customStops ?? [], customDays ?? []);

  const firstEntry = stages[0]?.entryDate;
  const lastExit = stages[stages.length - 1]?.exitDate;
  const fallbackWindow =
    firstEntry && lastExit
      ? `${formatHumanRange(firstEntry, lastExit)} (${totalNights}n)`
      : `${totalNights} nights`;

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-base font-medium text-stone-900 sm:text-lg">
            The {totalNights}-Night Arc at a Glance
          </h2>
          <p className="text-xs text-stone-500">
            Click any country segment or milestone card to jump directly
          </p>
        </div>
        <span className="font-mono text-[11px] font-medium text-stone-500">
          {dateWindowLabel ?? (isSea ? (is73 ? "Jul 5 – Sep 18 (76d)" : "Jul 5 – Sep 22 (80d)") : fallbackWindow)}
        </span>
      </div>

      {/* Proportional Multi-Country Bar */}
      <div className="mt-3 flex h-8 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        {stages.map((s) => {
          const theme = getCountryTheme(s.countryCode, s.name);
          const pct = (s.nights / totalNights) * 100;
          return (
            <Link
              key={`${s.countryCode}-${s.entryDate}`}
              href={`/itinerary?country=${s.countryCode}`}
              style={{ width: `${pct}%`, backgroundColor: theme.barHex }}
              className="group relative flex items-center justify-center px-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
              title={`${theme.name}: ${s.nights} nights (${formatHumanRange(s.entryDate, s.exitDate)})`}
            >
              <span className="truncate">
                {pct < 9 ? `${s.countryCode} ${s.nights}n` : `${theme.name} ${s.nights}n`}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Signature Milestone Thumbnails */}
      <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
        {milestones.map((m) => {
          const theme = getCountryTheme(m.countryCode);
          const isSelected = activeDayNumber === m.dayNumber;

          const cardInner = (
            <div
              className={cn(
                "group flex w-28 shrink-0 flex-col overflow-hidden rounded-xl border bg-stone-50/70 text-left transition-all hover:-translate-y-0.5 hover:border-stone-400 hover:bg-white",
                isSelected ? "border-stone-900 bg-white ring-2 ring-stone-900/15" : "border-stone-200",
              )}
            >
              <div className="relative h-14 w-full overflow-hidden bg-stone-200">
                <Image
                  src={withBasePath(m.image)}
                  alt={m.title}
                  width={224}
                  height={112}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  style={{ backgroundColor: theme.dotHex }}
                  className="absolute left-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white"
                />
                <span className="absolute bottom-1 right-1 rounded bg-stone-950/75 px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
                  D{m.dayNumber}
                </span>
              </div>
              <div className="p-2">
                <p className="font-mono text-[10px] font-medium text-stone-500">{m.dateLabel}</p>
                <p className="mt-0.5 truncate text-xs font-semibold text-stone-900">{m.title}</p>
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
    </div>
  );
}
