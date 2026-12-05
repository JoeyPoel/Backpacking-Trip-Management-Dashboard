import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches stages, stops, all days with activities, and active plan scoped to the active Trip.
 */
export async function getItineraryData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [plans, stages, stops, days] = await Promise.all([
    prisma.tripPlan.findMany({ where: { tripId }, orderBy: { totalNights: "desc" } }),
    prisma.countryStage.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } }),
    prisma.itineraryStop.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      include: { stage: true },
    }),
    prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      include: {
        stop: true,
        activities: { orderBy: { orderIndex: "asc" } },
      },
    }),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  return { activeTrip, plans, activePlan, stages, stops, days };
}
