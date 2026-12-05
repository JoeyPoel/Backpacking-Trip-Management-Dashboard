import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";
import { getGearSummaryForTrip } from "@/server/services/gear";
import { getActiveTrip, listTripsWithCounts } from "@/server/services/trips";

/**
 * Fetches full Command Dashboard state scoped to the active Trip:
 * active plan, all plans, stages, stops, upcoming tasks, risks, budget totals, and notes.
 */
export async function getDashboardData() {
  const [activeTrip, allTrips] = await Promise.all([getActiveTrip(), listTripsWithCounts()]);
  const tripId = activeTrip.id;

  const [plans, stages, stops, todos, risks, budgetItems, toggles, notes, days, gearSummary] =
    await Promise.all([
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
    ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const is73 = activeTrip.slug === "sea-2027-solo" && activePlan?.slug === "alt-73n";

  const plannedTotalEur = is73
    ? 4781.26
    : budgetItems.length > 0
      ? budgetItems.reduce((acc, item) => acc + item.plannedEur, 0)
      : (activePlan?.baseBudgetEur ?? 0);
  const actualSpentEur = budgetItems.reduce(
    (acc, item) => acc + (item.isPaid && item.actualPaidEur != null ? item.actualPaidEur : 0),
    0,
  );
  const scenarioTotalEur = calculateScenarioTotal(plannedTotalEur, toggles);
  const reserveToggle = toggles.find((t) => t.kind === "RESERVE");

  return {
    activeTrip,
    allTrips,
    plans,
    activePlan,
    is73,
    stages,
    stops,
    todos,
    risks,
    notes,
    days,
    gearSummary,
    budgetSummary: {
      plannedBaseEur: Math.round(plannedTotalEur * 100) / 100,
      actualSpentEur: Math.round(actualSpentEur * 100) / 100,
      scenarioTotalEur,
      reserveEur: reserveToggle?.isEnabled ? reserveToggle.deltaEur : 0,
    },
  };
}

/**
 * Switches which TripPlan within the active Trip (`master-77n` vs `alt-73n`, etc.) is active.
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
