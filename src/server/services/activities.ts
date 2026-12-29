import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "./trips";

const SPOT_EXCLUDED_LAYERS = new Set(["MAIN_STOPS", "DEPARTURE_HUBS", "TRANSPORT_LINES"]);

/**
 * Loads all scheduled daily activities (`DayActivity`) plus all activity/experience
 * KML map spots (`MapPin` excluding main stops & transit hubs) for the `/activities` view.
 */
export async function getAllActivitiesData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [days, stages, mapPins] = await Promise.all([
    prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      select: {
        id: true,
        dayNumber: true,
        date: true,
        dayOfWeek: true,
        countryCode: true,
        stop: {
          select: {
            id: true,
            slug: true,
            title: true,
            location: true,
          },
        },
        activities: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            orderIndex: true,
            timeSlot: true,
            title: true,
            category: true,
            eurCost: true,
            operationalWarning: true,
            holidayClosureTag: true,
            bookingUrl: true,
            imageUrl: true,
            isCompleted: true,
            isUserCreated: true,
          },
        },
      },
    }),
    prisma.countryStage.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        slug: true,
        countryCode: true,
        name: true,
        orderIndex: true,
      },
    }),
    prisma.mapPin.findMany({
      where: { tripId },
      orderBy: [{ layer: "asc" }, { orderIndex: "asc" }],
      select: {
        id: true,
        slug: true,
        layer: true,
        name: true,
        description: true,
        lat: true,
        lng: true,
        countryCode: true,
        imageUrl: true,
        priceTier: true,
        priceLabel: true,
        estimatedEur: true,
        isOffRoute: true,
        isOptional: true,
        status: true,
      },
    }),
  ]);

  const scheduled = days.flatMap((day) =>
    day.activities.map((act) => ({
      id: act.id,
      dayId: day.id,
      dayNumber: day.dayNumber,
      date: day.date,
      dayOfWeek: day.dayOfWeek,
      countryCode: day.countryCode,
      stopId: day.stop.id,
      stopSlug: day.stop.slug,
      stopTitle: day.stop.title,
      stopLocation: day.stop.location,
      timeSlot: act.timeSlot,
      title: act.title,
      category: act.category,
      eurCost: act.eurCost,
      operationalWarning: act.operationalWarning,
      holidayClosureTag: act.holidayClosureTag,
      bookingUrl: act.bookingUrl,
      imageUrl: act.imageUrl,
      isCompleted: act.isCompleted,
      isUserCreated: act.isUserCreated,
    })),
  );

  const dayOptions = days.map((d) => ({
    id: d.id,
    dayNumber: d.dayNumber,
    date: d.date,
    dayOfWeek: d.dayOfWeek,
    stopTitle: d.stop.title,
    countryCode: d.countryCode,
  }));

  const spots = mapPins.filter((p) => !SPOT_EXCLUDED_LAYERS.has(p.layer));

  const scheduledDone = scheduled.filter((a) => a.isCompleted).length;
  const scheduledNonTransit = scheduled.filter(
    (a) => a.category !== "TRANSIT" && a.category !== "ADMIN",
  ).length;
  const pricedEurTotal = Math.round(
    scheduled.reduce((acc, a) => acc + (a.eurCost ?? 0), 0) * 100,
  ) / 100;
  const spotsVisited = spots.filter((s) => s.status === "VISITED").length;
  const extraTotal = spots.filter((s) => s.layer.startsWith("EXTRA_")).length;

  return {
    activeTrip: {
      id: activeTrip.id,
      slug: activeTrip.slug,
      title: activeTrip.title,
    },
    stages,
    dayOptions,
    scheduled,
    spots,
    summary: {
      scheduledTotal: scheduled.length,
      scheduledNonTransit,
      scheduledDone,
      spotsTotal: spots.length,
      spotsVisited,
      extraTotal,
      pricedEurTotal,
    },
  };
}

export type AllActivitiesData = Awaited<ReturnType<typeof getAllActivitiesData>>;
