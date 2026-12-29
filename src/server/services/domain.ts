import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";
import { getGearSummaryForTrip } from "@/server/services/gear";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches all tasks scoped to the active Trip ordered chronologically & by phase.
 */
export async function getTodosData() {
  const activeTrip = await getActiveTrip();
  return prisma.todoTask.findMany({
    where: { tripId: activeTrip.id },
    orderBy: [{ orderIndex: "asc" }, { dueDate: "asc" }],
    include: { stop: { include: { stage: true } }, flight: true },
  });
}

/**
 * Fetches all risks, closures & Plan Bs plus country visa day-count guardrails for the active Trip.
 */
export async function getRisksData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [risks, stages] = await Promise.all([
    prisma.riskAndPlanB.findMany({
      where: { tripId },
      orderBy: [{ severity: "asc" }, { category: "asc" }],
      include: { stage: true },
    }),
    prisma.countryStage.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    }),
  ]);

  return { activeTrip, risks, stages };
}

/**
 * Fetches all categorized booking & verification links for the active Trip.
 */
export async function getLinksData() {
  const activeTrip = await getActiveTrip();
  return prisma.bookingLink.findMany({
    where: { tripId: activeTrip.id },
    orderBy: [{ isOfficialGov: "desc" }, { category: "asc" }, { title: "asc" }],
    include: { stage: true },
  });
}

/**
 * Fetches full 4-pillar budget items, modular scenario toggles, active plan, and totals for the active Trip.
 */
export async function getBudgetData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [plans, items, toggles, gearSummary] = await Promise.all([
    prisma.tripPlan.findMany({ where: { tripId }, orderBy: { totalNights: "desc" } }),
    prisma.budgetItem.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      include: { stop: true, flight: true },
    }),
    prisma.budgetScenarioToggle.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    }),
    getGearSummaryForTrip(tripId),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const seededBaseEur = items
    .filter((i) => !i.isUserCreated)
    .reduce((acc, item) => acc + item.plannedEur, 0);
  const customPlannedEur = items
    .filter((i) => i.isUserCreated)
    .reduce((acc, item) => acc + item.plannedEur, 0);
  const actualSpentEur = items.reduce(
    (acc, item) => acc + (item.isPaid && item.actualPaidEur != null ? item.actualPaidEur : 0),
    0,
  );

  const isCore94 = activeTrip.slug === "sea-2027-solo" && activePlan?.slug === "master-100n";
  const effectiveBaseEur = seededBaseEur + customPlannedEur;
  const scenarioTotalEur = calculateScenarioTotal(effectiveBaseEur, toggles);
  const cashNeededBaseEur = Math.max(0, Math.round((effectiveBaseEur - actualSpentEur) * 100) / 100);
  const cashNeededScenarioEur = Math.max(
    0,
    Math.round((scenarioTotalEur - actualSpentEur) * 100) / 100,
  );

  return {
    activeTrip,
    plans,
    activePlan,
    isCore94,
    items,
    toggles,
    gearSummary,
    totals: {
      seededBaseEur: Math.round(seededBaseEur * 100) / 100,
      customPlannedEur: Math.round(customPlannedEur * 100) / 100,
      effectiveBaseEur: Math.round(effectiveBaseEur * 100) / 100,
      scenarioTotalEur,
      actualSpentEur: Math.round(actualSpentEur * 100) / 100,
      cashNeededBaseEur,
      cashNeededScenarioEur,
    },
  };
}
