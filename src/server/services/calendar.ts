import { FlightScope } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseStringArray } from "@/lib/utils";
import type { CalendarEventItem } from "@/lib/ics";
import { getActiveTrip } from "@/server/services/trips";

export type CalendarExportScope = "full" | "deadlines" | "transit" | "stage";

function extractTimePair(text: string): { startTime?: string; endTime?: string } {
  const matches = text.match(/\b(\d{2}:\d{2})\b/g);
  if (!matches || matches.length === 0) return {};
  if (matches.length === 1) return { startTime: matches[0], endTime: matches[0] };
  return { startTime: matches[0], endTime: matches[1] };
}

/**
 * Builds normalized CalendarEventItems for the active Trip (pre-trip deadlines + trip schedule).
 */
export async function getCalendarEvents(options?: {
  scope?: CalendarExportScope;
  countryCode?: string;
}): Promise<CalendarEventItem[]> {
  const scope = options?.scope ?? "full";
  const countryFilter = options?.countryCode?.toUpperCase() || null;
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const needTodos = scope === "full" || scope === "deadlines";
  const needStopsAndDays = scope === "full" || scope === "stage";
  const needTransit = scope === "full" || scope === "transit" || scope === "stage";

  const [stops, days, flights, transitLegs, todos] = await Promise.all([
    needStopsAndDays
      ? prisma.itineraryStop.findMany({
          where: { tripId },
          orderBy: { orderIndex: "asc" },
          include: { stage: true },
        })
      : Promise.resolve([]),
    needStopsAndDays
      ? prisma.itineraryDay.findMany({
          where: { tripId },
          orderBy: { dayNumber: "asc" },
          include: { activities: { orderBy: { orderIndex: "asc" } }, stop: true },
        })
      : Promise.resolve([]),
    needTransit
      ? prisma.flight.findMany({ where: { tripId }, orderBy: { targetDate: "asc" } })
      : Promise.resolve([]),
    needTransit
      ? prisma.transitLeg.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } })
      : Promise.resolve([]),
    needTodos
      ? prisma.todoTask.findMany({
          where: { tripId, dueDate: { not: null } },
          orderBy: { dueDate: "asc" },
          include: { stop: { include: { stage: true } } },
        })
      : Promise.resolve([]),
  ]);

  const events: CalendarEventItem[] = [];

  if (scope === "full" || scope === "deadlines") {
    for (const todo of todos) {
      if (!todo.dueDate) continue;
      const todoCountry = todo.stop?.stage.countryCode ?? null;
      if (countryFilter && todoCountry && todoCountry !== countryFilter) continue;

      events.push({
        id: `todo-${todo.id}`,
        uid: todo.slug,
        title: `[Deadline] ${todo.title}`,
        category: "DEADLINE",
        countryCode: todoCountry,
        startDate: todo.dueDate,
        endDate: todo.dueDate,
        isAllDay: true,
        timezone: "Europe/Amsterdam",
        location: todo.stop?.location ?? "Netherlands / Online",
        bookingUrl: todo.linkedUrl ?? undefined,
        pnrCode: todo.bookingRef ?? undefined,
        warnings: [todo.windowLabel],
        description: todo.description,
      });
    }
  }

  if (scope === "full" || scope === "stage") {
    for (const stop of stops) {
      if (stop.nights === 0) continue;
      if (countryFilter && stop.stage.countryCode !== countryFilter) continue;

      const warnings = parseStringArray(stop.operationalWarningsJson);
      events.push({
        id: `stop-${stop.id}`,
        uid: `stay-${stop.slug}`,
        title: `Stay: ${stop.title} (${stop.nights}n)`,
        category: "STAY",
        countryCode: stop.stage.countryCode,
        startDate: stop.startDate,
        endDate: stop.endDate,
        isAllDay: true,
        timezone: stop.timezone,
        location: stop.location,
        pnrCode: stop.bookedConfirmation ?? undefined,
        warnings,
        description: [
          stop.bookedHostelName ? `Booked Hostel: ${stop.bookedHostelName}` : `Hostel options: ${stop.priceRangeNote}`,
          stop.notes ? `Notes: ${stop.notes}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      });
    }

    for (const day of days) {
      if (countryFilter && day.countryCode !== countryFilter) continue;
      if (day.holidayOrClosure) {
        events.push({
          id: `holiday-${day.id}`,
          uid: `warn-${day.slug}`,
          title: `Alert: ${day.holidayOrClosure}`,
          category: "WARNING",
          countryCode: day.countryCode,
          startDate: day.date,
          endDate: day.date,
          isAllDay: true,
          timezone: day.timezone,
          location: day.stop.location,
          warnings: [day.holidayOrClosure],
          description: `Day ${day.dayNumber}: ${day.summary}`,
        });
      }

      for (const act of day.activities) {
        if (act.category === "TRANSIT") continue;
        const times = act.timeSlot ? extractTimePair(act.timeSlot) : {};
        events.push({
          id: `act-${act.id}`,
          uid: act.slug,
          title: act.title,
          category: "ACTIVITY",
          countryCode: day.countryCode,
          startDate: day.date,
          endDate: day.date,
          startTime: times.startTime,
          endTime: times.endTime,
          isAllDay: !times.startTime,
          timezone: day.timezone,
          location: day.stop.location,
          bookingUrl: act.bookingUrl ?? undefined,
          warnings: [act.operationalWarning, act.holidayClosureTag].filter(
            (w): w is string => Boolean(w),
          ),
          description: `Day ${day.dayNumber} (${day.dayOfWeek}) — ${day.summary}`,
        });
      }
    }
  }

  if (scope === "full" || scope === "transit" || scope === "stage") {
    for (const fl of flights) {
      if (fl.scope === FlightScope.BYPASS_OPTION && fl.bookingStatus !== "BOOKED") continue;
      if (fl.scope === FlightScope.INTERCONTINENTAL_OPTION && !fl.isRecommended) continue;

      const countryMap: Record<string, string> = {
        CNX: "TH",
        BKK: "TH",
        USM: "TH",
        KBV: "TH",
        PEN: "MY",
        KUL: "MY",
        SIN: "SG",
        YIA: "ID",
        LBJ: "ID",
        DPS: "ID",
        SAI: "KH",
        HAN: "VN",
        DLI: "VN",
        LPQ: "LA",
        AMS: "TH",
        "AMS/DUS": "TH",
      };
      const flightCountry = countryMap[fl.originIata] ?? null;
      if (countryFilter && flightCountry && flightCountry !== countryFilter) continue;

      const times = extractTimePair(fl.targetTimeWindow);
      events.push({
        id: `flight-${fl.id}`,
        uid: `flt-${fl.slug}`,
        title: `Flight: ${fl.title}`,
        category: "FLIGHT",
        countryCode: flightCountry,
        startDate: fl.targetDate,
        endDate: fl.targetDate,
        startTime: times.startTime,
        endTime: times.endTime,
        isAllDay: !times.startTime,
        timezone: fl.timezone,
        location: `${fl.originIata} → ${fl.destinationIata}`,
        bookingUrl: fl.bookingUrl ?? undefined,
        pnrCode: fl.pnrCode ?? undefined,
        warnings: [fl.baggageRule, fl.baggageTrapWarning, fl.transitRiskNote].filter(
          (w): w is string => Boolean(w),
        ),
        description: `${fl.airline} ${fl.flightNumber ?? ""} | ${fl.targetTimeWindow}`.trim(),
      });
    }

    for (const tr of transitLegs) {
      if (countryFilter && tr.countryCode !== countryFilter) continue;
      const times = extractTimePair(tr.scheduleText);
      events.push({
        id: `transit-${tr.id}`,
        uid: tr.slug,
        title: `Transit: ${tr.title}`,
        category: "TRANSIT",
        countryCode: tr.countryCode,
        startDate: tr.targetDate,
        endDate: tr.targetDate,
        startTime: times.startTime,
        endTime: times.endTime,
        isAllDay: !times.startTime,
        timezone: tr.timezone,
        location: `${tr.departureHub} → ${tr.arrivalHub}`,
        bookingUrl: tr.bookingUrl ?? undefined,
        pnrCode: tr.pnrCode ?? undefined,
        warnings: [tr.criticalWarning].filter((w): w is string => Boolean(w)),
        description: `${tr.operator} | ${tr.scheduleText} | Cost: ${tr.localCostText}`,
      });
    }
  }

  return events.sort((a, b) => a.startDate.localeCompare(b.startDate));
}
