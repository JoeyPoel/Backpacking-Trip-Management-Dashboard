import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";
import { getGearSummaryForTrip } from "@/server/services/gear";
import { getMapSummaryForTrip } from "@/server/services/map";
import { getWeatherSummaryForTrip } from "@/server/services/weather";
import { getWishlistSummaryForTrip } from "@/server/services/wishlist";
import { getActiveTrip, listTripsWithCounts } from "@/server/services/trips";

/**
 * Fetches full Command Dashboard state scoped to the active Trip:
 * active plan, all plans, stages, stops, upcoming tasks, risks, budget totals,
 * map/weather/wishlist summaries, gear readiness, and notes.
 */
export async function getDashboardData() {
  const [activeTrip, allTrips] = await Promise.all([getActiveTrip(), listTripsWithCounts()]);
  const tripId = activeTrip.id;

  const [
    plans,
    stages,
    stops,
    todos,
    risks,
    budgetItems,
    toggles,
    notes,
    days,
    gearSummary,
    mapSummary,
    weatherSummary,
    wishlistSummary,
  ] = await Promise.all([
    prisma.tripPlan.findMany({ where: { tripId }, orderBy: { totalNights: "desc" } }),
    prisma.countryStage.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } }),
    prisma.itineraryStop.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      include: { stage: true },
    }),
    prisma.todoTask.findMany({
      where: { tripId },
      orderBy: [{ dueDate: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.riskAndPlanB.findMany({
      where: { tripId },
      orderBy: [{ severity: "asc" }, { title: "asc" }],
    }),
    prisma.budgetItem.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } }),
    prisma.budgetScenarioToggle.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } }),
    prisma.tripNote.findMany({
      where: { tripId },
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      include: { activities: { orderBy: { orderIndex: "asc" } }, stop: true },
    }),
    getGearSummaryForTrip(tripId),
    getMapSummaryForTrip(tripId),
    getWeatherSummaryForTrip(tripId),
    getWishlistSummaryForTrip(tripId),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const isCore94 = activeTrip.slug === "sea-2027-solo" && activePlan?.slug === "core-94n";

  const plannedTotalEur =
    budgetItems.length > 0
      ? budgetItems.reduce((acc, item) => acc + item.plannedEur, 0)
      : (activePlan?.baseBudgetEur ?? 0);
  const actualSpentEur = budgetItems.reduce(
    (acc, item) => acc + (item.isPaid && item.actualPaidEur != null ? item.actualPaidEur : 0),
    0,
  );
  const scenarioTotalEur = calculateScenarioTotal(plannedTotalEur, toggles);
  const reserveToggle = toggles.find((t) => t.kind === "RESERVE");
  const cashNeededBaseEur = Math.max(0, Math.round((plannedTotalEur - actualSpentEur) * 100) / 100);
  const cashNeededScenarioEur = Math.max(
    0,
    Math.round((scenarioTotalEur - actualSpentEur) * 100) / 100,
  );

  return {
    activeTrip,
    allTrips,
    plans,
    activePlan,
    isCore94,
    stages,
    stops,
    todos,
    risks,
    notes,
    days,
    gearSummary,
    mapSummary,
    weatherSummary,
    wishlistSummary,
    budgetSummary: {
      plannedBaseEur: Math.round(plannedTotalEur * 100) / 100,
      actualSpentEur: Math.round(actualSpentEur * 100) / 100,
      scenarioTotalEur,
      reserveEur: reserveToggle?.isEnabled ? reserveToggle.deltaEur : 0,
      cashNeededBaseEur,
      cashNeededScenarioEur,
    },
  };
}

/**
 * Switches which TripPlan within the active Trip (`full-100n` vs `core-94n`, etc.) is active.
 */
export async function setActiveTripPlan(slug: string) {
  const activeTrip = await getActiveTrip();
  return prisma.$transaction(async (tx) => {
    const target = await tx.tripPlan.findFirst({
      where: { tripId: activeTrip.id, slug },
    });
    if (!target) {
      throw new Error(`TripPlan "${slug}" does not belong to active trip "${activeTrip.slug}".`);
    }
    await tx.tripPlan.updateMany({
      where: { tripId: activeTrip.id },
      data: { isActive: false },
    });
    return tx.tripPlan.update({
      where: { id: target.id },
      data: { isActive: true },
    });
  });
}
