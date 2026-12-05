import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";

/**
 * Fetches full Command Dashboard state: active plan, all plans, stages, stops, upcoming tasks,
 * high-priority risks, budget totals, and pinned notes.
 */
export async function getDashboardData() {
  const [plans, stages, stops, todos, risks, budgetItems, toggles, notes, days] =
    await Promise.all([
      prisma.tripPlan.findMany({ orderBy: { totalNights: "desc" } }),
      prisma.countryStage.findMany({ orderBy: { orderIndex: "asc" } }),
      prisma.itineraryStop.findMany({
        orderBy: { orderIndex: "asc" },
        include: { stage: true },
      }),
      prisma.todoTask.findMany({
        orderBy: [{ dueDate: "asc" }, { orderIndex: "asc" }],
      }),
      prisma.riskAndPlanB.findMany({
        orderBy: [{ severity: "asc" }, { title: "asc" }],
      }),
      prisma.budgetItem.findMany({ orderBy: { orderIndex: "asc" } }),
      prisma.budgetScenarioToggle.findMany({ orderBy: { orderIndex: "asc" } }),
      prisma.tripNote.findMany({ orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }] }),
      prisma.itineraryDay.findMany({
        orderBy: { dayNumber: "asc" },
        include: { activities: { orderBy: { orderIndex: "asc" } }, stop: true },
      }),
    ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const is73 = activePlan?.slug === "alt-73n";

  const plannedTotalEur = is73
    ? 4781.26
    : budgetItems.reduce((acc, item) => acc + item.plannedEur, 0);
  const actualSpentEur = budgetItems.reduce(
    (acc, item) => acc + (item.isPaid && item.actualPaidEur != null ? item.actualPaidEur : 0),
    0,
  );
  const scenarioTotalEur = calculateScenarioTotal(plannedTotalEur, toggles);
  const reserveToggle = toggles.find((t) => t.kind === "RESERVE");

  return {
    plans,
    activePlan,
    is73,
    stages,
    stops,
    todos,
    risks,
    notes,
    days,
    budgetSummary: {
      plannedBaseEur: Math.round(plannedTotalEur * 100) / 100,
      actualSpentEur: Math.round(actualSpentEur * 100) / 100,
      scenarioTotalEur,
      reserveEur: reserveToggle?.isEnabled ? reserveToggle.deltaEur : 0,
    },
  };
}

/**
 * Switches which TripPlan (`master-77n` vs `alt-73n`) is currently active.
 */
export async function setActiveTripPlan(slug: "master-77n" | "alt-73n") {
  return prisma.$transaction(async (tx) => {
    await tx.tripPlan.updateMany({ data: { isActive: false } });
    return tx.tripPlan.update({
      where: { slug },
      data: { isActive: true },
    });
  });
}
