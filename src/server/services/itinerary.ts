import { prisma } from "@/lib/prisma";

/**
 * Fetches stages, stops, all 80 days with activities, and active plan for the Master Itinerary view.
 */
export async function getItineraryData() {
  const [plans, stages, stops, days] = await Promise.all([
    prisma.tripPlan.findMany({ orderBy: { totalNights: "desc" } }),
    prisma.countryStage.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.itineraryStop.findMany({
      orderBy: { orderIndex: "asc" },
      include: { stage: true },
    }),
    prisma.itineraryDay.findMany({
      orderBy: { dayNumber: "asc" },
      include: {
        stop: true,
        activities: { orderBy: { orderIndex: "asc" } },
      },
    }),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  return { plans, activePlan, stages, stops, days };
}
