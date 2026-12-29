import { prisma } from "@/lib/prisma";
import { calculateScenarioTotal } from "@/lib/fx";
import { getGearSummaryForTrip } from "@/server/services/gear";
import { getMapSummaryForTrip } from "@/server/services/map";
import { getWeatherSummaryForTrip } from "@/server/services/weather";
import { getWishlistSummaryForTrip } from "@/server/services/wishlist";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches trimmed Command Dashboard state scoped to the active Trip.
 * Projects only the fields rendered by `/` to keep the SSR/RSC payload compact.
 */
export async function getDashboardData() {
  const activeTrip = await getActiveTrip();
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
    }),
    getGearSummaryForTrip(tripId),
    getMapSummaryForTrip(tripId),
    getWeatherSummaryForTrip(tripId),
    getWishlistSummaryForTrip(tripId),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  const isCore94 = activeTrip.slug === "sea-2027-solo" && activePlan?.slug === "core-94n";

  const stopSlugById = new Map(stops.map((s) => [s.id, s.slug]));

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

  const todoStats = {
    total: todos.length,
    done: todos.filter((t) => t.status === "DONE").length,
    criticalRemaining: todos.filter((t) => t.priority === "CRITICAL" && t.status !== "DONE").length,
  };

  const urgentTodos = todos
    .filter((t) => t.status !== "DONE" && t.status !== "SKIPPED")
    .slice(0, 3)
    .map((t) => ({
      id: t.id,
      status: t.status,
      windowLabel: t.windowLabel,
      priority: t.priority,
      verificationStatus: t.verificationStatus,
      title: t.title,
      description: t.description,
      linkedUrl: t.linkedUrl,
    }));

  const priorityRisks = risks
    .filter((r) => r.status !== "MITIGATED" || r.verificationStatus === "NEEDS_LIVE_CHECK")
    .slice(0, 3)
    .map((r) => ({
      id: r.id,
      title: r.title,
      severity: r.severity,
      planBAction: r.planBAction,
    }));

  const pinnedNotes = notes
    .filter((n) => n.isPinned)
    .slice(0, 3)
    .map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
    }));

  return {
    activeTrip: {
      id: activeTrip.id,
      slug: activeTrip.slug,
      title: activeTrip.title,
      subtitle: activeTrip.subtitle,
      coverImage: activeTrip.coverImage,
    },
    activePlan: activePlan
      ? {
          id: activePlan.id,
          slug: activePlan.slug,
          name: activePlan.name,
          outboundDate: activePlan.outboundDate,
          returnDepartDate: activePlan.returnDepartDate,
          returnLandNlDate: activePlan.returnLandNlDate,
          totalNights: activePlan.totalNights,
          indonesiaVisaType: activePlan.indonesiaVisaType,
        }
      : null,
    isCore94,
    stages: stages.map((st) => ({
      id: st.id,
      slug: st.slug,
      countryCode: st.countryCode,
      name: st.name,
      entryDate: st.entryDate,
      exitDate: st.exitDate,
      nights: st.nights,
      inclusiveCalendarDays: st.inclusiveCalendarDays,
      visaLimitDays: st.visaLimitDays,
      arrivalCardName: st.arrivalCardName,
      dailyLivingRateEur: st.dailyLivingRateEur,
    })),
    stops: stops.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      location: s.location,
      startDate: s.startDate,
      endDate: s.endDate,
      nights: s.nights,
      timezone: s.timezone,
      imageUrl: s.imageUrl,
      operationalWarningsJson: s.operationalWarningsJson,
      stage: {
        id: s.stage.id,
        countryCode: s.stage.countryCode,
        name: s.stage.name,
      },
    })),
    todoStats,
    urgentTodos,
    priorityRisks,
    pinnedNotes,
    days: days.map((d) => ({
      id: d.id,
      dayNumber: d.dayNumber,
      date: d.date,
      dayOfWeek: d.dayOfWeek,
      title: d.title,
      summary: d.summary,
      countryCode: d.countryCode,
      stopId: d.stopId,
      stopSlug: stopSlugById.get(d.stopId) ?? "",
    })),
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
