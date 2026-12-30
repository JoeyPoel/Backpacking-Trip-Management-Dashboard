import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "./trips";

/**
 * Loads all vaccination records, linked budget/task items, and readiness totals
 * for the active trip.
 */
export async function getVaccinationsData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [vaccinations, budgetItems, todos] = await Promise.all([
    prisma.vaccinationRecord.findMany({
      where: { tripId },
      orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
    }),
    prisma.budgetItem.findMany({
      where: { tripId, slug: "bdg-ggd-vaccines" },
    }),
    prisma.todoTask.findMany({
      where: { tripId, slug: { in: ["td-dutch-aanvullende", "td-ggd-vaccines"] } },
      orderBy: { orderIndex: "asc" },
    }),
  ]);

  const coreItems = vaccinations.filter((v) => v.priority === "CORE");
  const coreCompleted = coreItems.filter((v) => v.status === "COMPLETED").length;
  const dosesRequired = coreItems.reduce((acc, v) => acc + v.dosesRequired, 0);
  const dosesCompleted = coreItems.reduce((acc, v) => acc + v.dosesCompleted, 0);
  const estimatedCoreEur = Math.round(
    coreItems.reduce((acc, v) => acc + v.estimatedEur, 0) * 100,
  ) / 100;
  const rabiesItem = vaccinations.find((v) => v.slug === "vac-rabies-prep");
  const optionalRabiesEur = rabiesItem?.estimatedEur ?? 194;
  const actualPaidEur = Math.round(
    vaccinations.reduce((acc, v) => acc + (v.actualPaidEur ?? 0), 0) * 100,
  ) / 100;
  const reimbursedEur = Math.round(
    vaccinations.reduce((acc, v) => acc + (v.reimbursedEur ?? 0), 0) * 100,
  ) / 100;
  const netOutOfPocketEur = Math.max(0, Math.round((actualPaidEur - reimbursedEur) * 100) / 100);

  return {
    activeTrip,
    vaccinations,
    linkedBudgetItem: budgetItems[0] ?? null,
    linkedTodos: todos,
    summary: {
      totalItems: vaccinations.length,
      coreCompleted,
      coreTotal: coreItems.length,
      dosesCompleted,
      dosesRequired,
      estimatedCoreEur,
      sweetSpotEur: budgetItems[0]?.plannedEur ?? 198,
      optionalRabiesEur,
      actualPaidEur,
      reimbursedEur,
      netOutOfPocketEur,
    },
  };
}

export type VaccinationsData = Awaited<ReturnType<typeof getVaccinationsData>>;
