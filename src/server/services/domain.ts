import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";

/**
 * Fetches all tasks ordered chronologically & by phase.
 */
export async function getTodosData() {
  return prisma.todoTask.findMany({
    orderBy: [{ orderIndex: "asc" }, { dueDate: "asc" }],
    include: { stop: { include: { stage: true } }, flight: true },
  });
}

/**
 * Fetches all risks, closures & Plan Bs plus country visa day-count guardrails.
 */
export async function getRisksData() {
  const [risks, stages] = await Promise.all([
    prisma.riskAndPlanB.findMany({
      orderBy: [{ severity: "asc" }, { category: "asc" }],
      include: { stage: true },
    }),
    prisma.countryStage.findMany({ orderBy: { orderIndex: "asc" } }),
  ]);

  return { risks, stages };
}

/**
 * Fetches all categorized booking & verification links.
 */
export async function getLinksData() {
  return prisma.bookingLink.findMany({
    orderBy: [{ isOfficialGov: "desc" }, { category: "asc" }, { title: "asc" }],
    include: { stage: true },
  });
}

/**
 * Fetches full 4-pillar budget items, modular scenario toggles, active plan, and totals.
 */
export async function getBudgetData() {
  const [plans, items, toggles] = await Promise.all([
    prisma.tripPlan.findMany({ orderBy: { totalNights: "desc" } }),
    prisma.budgetItem.findMany({
      orderBy: { orderIndex: "asc" },
      include: { stop: true, flight: true },
    }),
    prisma.budgetScenarioToggle.findMany({ orderBy: { orderIndex: "asc" } }),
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

  const is73 = activePlan?.slug === "alt-73n";
  const effectiveBaseEur = is73 ? 4781.26 + customPlannedEur : seededBaseEur + customPlannedEur;
  const scenarioTotalEur = calculateScenarioTotal(effectiveBaseEur, toggles);

  return {
    plans,
    activePlan,
    is73,
    items,
    toggles,
    totals: {
      seededBaseEur: Math.round(seededBaseEur * 100) / 100,
      customPlannedEur: Math.round(customPlannedEur * 100) / 100,
      effectiveBaseEur: Math.round(effectiveBaseEur * 100) / 100,
      scenarioTotalEur,
      actualSpentEur: Math.round(actualSpentEur * 100) / 100,
    },
  };
}
