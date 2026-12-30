import { buildPacingModel } from "@/lib/pacing";
import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches trimmed trip records and computes the Nights & Travel Pacing model
 * for `/pacing` with zero unused payloads.
 */
export async function getPacingData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [plans, stages, stops, days, flights, transitLegs] = await Promise.all([
    prisma.tripPlan.findMany({
      where: { tripId },
      orderBy: { totalNights: "desc" },
      select: {
        id: true,
        slug: true,
        name: true,
        totalNights: true,
        outboundDate: true,
        returnDepartDate: true,
        isActive: true,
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
        entryDate: true,
        exitDate: true,
        nights: true,
      },
    }),
    prisma.itineraryStop.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        slug: true,
        stageId: true,
        orderIndex: true,
        title: true,
        location: true,
        category: true,
        startDate: true,
        endDate: true,
        nights: true,
        isBundledNight: true,
        isOptional: true,
        stage: { select: { countryCode: true } },
      },
    }),
    prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      select: {
        id: true,
        stopId: true,
        dayNumber: true,
        date: true,
        dayOfWeek: true,
        title: true,
        summary: true,
        countryCode: true,
        isTransitDay: true,
        isBufferDay: true,
        holidayOrClosure: true,
        activities: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            timeSlot: true,
            title: true,
            category: true,
          },
        },
      },
    }),
    prisma.flight.findMany({
      where: { tripId },
      orderBy: { targetDate: "asc" },
      select: {
        id: true,
        slug: true,
        scope: true,
        title: true,
        originIata: true,
        destinationIata: true,
        airline: true,
        flightNumber: true,
        targetDate: true,
        targetTimeWindow: true,
      },
    }),
    prisma.transitLeg.findMany({
      where: { tripId },
      orderBy: [{ targetDate: "asc" }, { orderIndex: "asc" }],
      select: {
        id: true,
        slug: true,
        countryCode: true,
        mode: true,
        title: true,
        operator: true,
        departureHub: true,
        arrivalHub: true,
        targetDate: true,
        scheduleText: true,
      },
    }),
  ]);

  const model = buildPacingModel({
    stages,
    stops,
    days,
    flights,
    transitLegs,
  });

  return {
    activeTrip: {
      id: activeTrip.id,
      slug: activeTrip.slug,
      title: activeTrip.title,
      subtitle: activeTrip.subtitle,
    },
    activePlan: plans.find((p) => p.isActive) ?? plans[0] ?? null,
    stages,
    ...model,
  };
}

export type PacingData = Awaited<ReturnType<typeof getPacingData>>;
