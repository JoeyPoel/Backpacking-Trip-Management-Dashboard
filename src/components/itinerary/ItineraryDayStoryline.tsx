"use client";

import Image from "next/image";
import { Card, CountryBadge, StatusPill } from "@/components/ui/Primitives";
import { ActivityCategoryIcon } from "@/components/itinerary/ActivityCategoryIcon";
import { getActivityMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import { formatHumanDate, getCountryTheme, getStopMedia } from "@/lib/destination-media";
import { formatEur, formatLocalCurrency } from "@/lib/fx";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;

/**
 * Day-by-day visual storyline list with stop thumbnails, holiday/closure pills, and activity cards.
 */
export function ItineraryDayStoryline({
  days,
  stopsById,
}: {
  days: ItineraryData["days"];
  stopsById: Map<string, ItineraryData["stops"][number]>;
}) {
  return (
    <div className="space-y-3">
      {days.map((day) => {
        const stop = stopsById.get(day.stopId);
        const stopSlug = stop?.slug ?? "";
        const stopTitle = stop?.title ?? "";
        const theme = getCountryTheme(day.countryCode);
        const media = getStopMedia(stopSlug, day.countryCode);

        return (
          <Card
            key={day.id}
            style={{ borderLeftColor: theme.borderHex }}
            className="overflow-hidden border-l-4 p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <Image
                  src={withBasePath(media.image)}
                  alt={media.alt}
                  width={160}
                  height={112}
                  className="hidden h-14 w-20 shrink-0 rounded-lg border border-stone-200 object-cover sm:block"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-stone-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                      Day {day.dayNumber}
                    </span>
                    <span className="font-mono text-xs font-medium text-stone-700">
                      {day.dayOfWeek}, {formatHumanDate(day.date)}
                    </span>
                    <CountryBadge countryCode={day.countryCode} />
                    {stopTitle ? (
                      <span className="text-xs text-stone-400">· {stopTitle}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-1 font-serif text-base font-medium text-stone-900">
                    {day.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-600">{day.summary}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-1.5">
                {day.isTransitDay ? <StatusPill value="TARGETED" label="Transit" /> : null}
                {day.isBufferDay ? <StatusPill value="MITIGATED" label="Buffer" /> : null}
                {day.holidayOrClosure ? (
                  <StatusPill value="CRITICAL" label={day.holidayOrClosure} />
                ) : null}
              </div>
            </div>

            {day.activities.length > 0 ? (
              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-stone-100 pt-3 sm:grid-cols-2">
                {day.activities.map((act) => {
                  const actMedia = getActivityMedia({
                    title: act.title,
                    category: act.category,
                    countryCode: day.countryCode,
                    stopSlug,
                  });
                  return (
                    <div
                      key={act.id}
                      className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2"
                    >
                      <Image
                        src={withBasePath(actMedia.image)}
                        alt={actMedia.alt}
                        width={128}
                        height={96}
                        className="h-12 w-16 shrink-0 rounded-lg border border-stone-200 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold ${actMedia.meta.badgeClass}`}
                          >
                            <ActivityCategoryIcon category={act.category} />
                            {actMedia.meta.label}
                          </span>
                          {act.timeSlot ? (
                            <span className="font-mono text-xs text-stone-600">
                              {act.timeSlot}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs font-medium text-stone-900">
                          {act.title}
                        </p>
                      </div>
                      {act.localCostAmount && act.localCurrency ? (
                        <span className="shrink-0 font-mono text-xs font-semibold text-stone-600">
                          {formatLocalCurrency(act.localCostAmount, act.localCurrency)}
                        </span>
                      ) : act.eurCost ? (
                        <span className="shrink-0 font-mono text-xs font-semibold text-stone-600">
                          {formatEur(act.eurCost)}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
