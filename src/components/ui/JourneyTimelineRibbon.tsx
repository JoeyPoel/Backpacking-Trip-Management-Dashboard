"use client";

import Image from "next/image";
import Link from "next/link";
import { getCountryTheme } from "@/lib/destination-media";
import { cn } from "@/lib/utils";

export interface JourneyMilestone {
  dayNumber: number;
  dateLabel: string;
  title: string;
  stopSlug: string;
  countryCode: "TH" | "MY" | "SG" | "ID";
  image: string;
}

const MILESTONES_77: JourneyMilestone[] = [
  {
    dayNumber: 1,
    dateLabel: "Jul 5",
    title: "Depart NL",
    stopSlug: "outbound-flight",
    countryCode: "TH",
    image: "/images/destinations/bangkok.png",
  },
  {
    dayNumber: 5,
    dateLabel: "Jul 9",
    title: "Sleeper #9",
    stopSlug: "srt-sleeper-9",
    countryCode: "TH",
    image: "/images/destinations/chiang-mai.png",
  },
  {
    dayNumber: 16,
    dateLabel: "Jul 20",
    title: "Full Moon",
    stopSlug: "koh-phangan",
    countryCode: "TH",
    image: "/images/destinations/thai-islands.png",
  },
  {
    dayNumber: 28,
    dateLabel: "Aug 1",
    title: "PADI Course",
    stopSlug: "perhentian-kecil",
    countryCode: "MY",
    image: "/images/destinations/perhentian.png",
  },
  {
    dayNumber: 34,
    dateLabel: "Aug 7",
    title: "Canopy Walk",
    stopSlug: "taman-negara",
    countryCode: "MY",
    image: "/images/destinations/taman-negara.png",
  },
  {
    dayNumber: 44,
    dateLabel: "Aug 17",
    title: "Singapore",
    stopSlug: "singapore",
    countryCode: "SG",
    image: "/images/destinations/singapore.png",
  },
  {
    dayNumber: 51,
    dateLabel: "Aug 24",
    title: "Mt. Bromo",
    stopSlug: "cemoro-lawang-bromo",
    countryCode: "ID",
    image: "/images/destinations/java-bromo.png",
  },
  {
    dayNumber: 68,
    dateLabel: "Sep 10",
    title: "Rinjani 3D2N",
    stopSlug: "mount-rinjani",
    countryCode: "ID",
    image: "/images/destinations/bali-ubud.png",
  },
  {
    dayNumber: 72,
    dateLabel: "Sep 14",
    title: "Komodo 4D3N",
    stopSlug: "komodo-liveaboard",
    countryCode: "ID",
    image: "/images/destinations/komodo-rinjani.png",
  },
  {
    dayNumber: 79,
    dateLabel: "Sep 21",
    title: "Fly Home",
    stopSlug: "return-flight",
    countryCode: "ID",
    image: "/images/destinations/bali-ubud.png",
  },
];

const MILESTONES_73: JourneyMilestone[] = [
  ...MILESTONES_77.slice(0, 7),
  {
    dayNumber: 66,
    dateLabel: "Sep 8",
    title: "Rinjani 3D2N",
    stopSlug: "mount-rinjani",
    countryCode: "ID",
    image: "/images/destinations/bali-ubud.png",
  },
  {
    dayNumber: 69,
    dateLabel: "Sep 11",
    title: "Komodo Sat",
    stopSlug: "komodo-liveaboard",
    countryCode: "ID",
    image: "/images/destinations/komodo-rinjani.png",
  },
  {
    dayNumber: 75,
    dateLabel: "Sep 17",
    title: "Fly Home",
    stopSlug: "return-flight",
    countryCode: "ID",
    image: "/images/destinations/bali-ubud.png",
  },
];

/**
 * Interactive 80-day visual journey ribbon with proportional 4-country bars and 10 signature milestone cards.
 */
export function JourneyTimelineRibbon({
  is73 = false,
  activeDayNumber,
  onSelectDay,
}: {
  is73?: boolean;
  activeDayNumber?: number;
  onSelectDay?: (dayNumber: number) => void;
}) {
  const stages = [
    { code: "TH" as const, nights: 21, dates: "Jul 6 – Jul 27" },
    { code: "MY" as const, nights: 21, dates: "Jul 27 – Aug 17" },
    { code: "SG" as const, nights: 3, dates: "Aug 17 – Aug 20" },
    { code: "ID" as const, nights: is73 ? 28 : 32, dates: is73 ? "Aug 20 – Sep 17" : "Aug 20 – Sep 21" },
  ];
  const totalNights = stages.reduce((acc, s) => acc + s.nights, 0);
  const milestones = is73 ? MILESTONES_73 : MILESTONES_77;

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-base font-medium text-stone-900 sm:text-lg">
            The {totalNights}-Night Arc at a Glance
          </h2>
          <p className="text-xs text-stone-500">
            North-to-south monsoon-proof corridor · Click any country or milestone to explore
          </p>
        </div>
        <span className="font-mono text-[11px] font-medium text-stone-500">
          {is73 ? "Jul 5 – Sep 18 (76d)" : "Jul 5 – Sep 22 (80d)"}
        </span>
      </div>

      {/* Proportional 4-Country Bar */}
      <div className="mt-3 flex h-8 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        {stages.map((s) => {
          const theme = getCountryTheme(s.code);
          const pct = (s.nights / totalNights) * 100;
          return (
            <Link
              key={s.code}
              href={`/itinerary?country=${s.code}`}
              style={{ width: `${pct}%`, backgroundColor: theme.barHex }}
              className="group relative flex items-center justify-center px-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
              title={`${theme.name}: ${s.nights} nights (${s.dates})`}
            >
              <span className="truncate">
                {s.code === "SG" ? "SG 3n" : `${theme.name} ${s.nights}n`}
              </span>
            </Link>
          );
        })}
      </div>

      {/* 10 Signature Milestone Thumbnails */}
      <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1">
        {milestones.map((m) => {
          const theme = getCountryTheme(m.countryCode);
          const isSelected = activeDayNumber === m.dayNumber;

          const cardInner = (
            <div
              className={cn(
                "group flex w-28 shrink-0 flex-col overflow-hidden rounded-xl border bg-stone-50/70 text-left transition-all hover:-translate-y-0.5 hover:border-stone-400 hover:bg-white",
                isSelected ? "border-stone-900 ring-2 ring-stone-900/15 bg-white" : "border-stone-200",
              )}
            >
              <div className="relative h-14 w-full overflow-hidden bg-stone-200">
                <Image
                  src={m.image}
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
