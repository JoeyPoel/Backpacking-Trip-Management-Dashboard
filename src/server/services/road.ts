import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "./trips";

/**
 * Loads a lean, mobile-optimized payload with explicit field projections for
 * On-the-Road Mode (`/today`) and offline pocket caching.
 */
export async function getRoadModeData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [plans, stages, stops, days, flights, transitLegs, todos, risks, budgetItems, mapPins] =
    await Promise.all([
      prisma.tripPlan.findMany({
        where: { tripId },
        select: {
          id: true,
          slug: true,
          name: true,
          outboundDate: true,
          returnDepartDate: true,
          totalNights: true,
          baseBudgetEur: true,
          indonesiaVisaType: true,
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
          entryDate: true,
          exitDate: true,
          nights: true,
          inclusiveCalendarDays: true,
          visaLimitDays: true,
          arrivalCardName: true,
          arrivalCardUrl: true,
          arrivalCardWindow: true,
          atmRules: true,
          criticalCaveats: true,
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
          startDate: true,
          endDate: true,
          nights: true,
          timezone: true,
          lat: true,
          lng: true,
          bookingStatus: true,
          bookedHostelName: true,
          bookedAddress: true,
          bookedConfirmation: true,
          bookedPriceEur: true,
          operationalWarningsJson: true,
          notes: true,
          stage: {
            select: {
              countryCode: true,
              name: true,
            },
          },
        },
      }),
      prisma.itineraryDay.findMany({
        where: { tripId },
        orderBy: { dayNumber: "asc" },
        select: {
          id: true,
          dayNumber: true,
          date: true,
          dayOfWeek: true,
          stopId: true,
          countryCode: true,
          title: true,
          summary: true,
          holidayOrClosure: true,
          isTransitDay: true,
          isBufferDay: true,
          activities: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              timeSlot: true,
              title: true,
              category: true,
              eurCost: true,
              operationalWarning: true,
              isCompleted: true,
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
          baggageRule: true,
          baggageTrapWarning: true,
          bookingStatus: true,
          pnrCode: true,
          bookingUrl: true,
        },
      }),
      prisma.transitLeg.findMany({
        where: { tripId },
        orderBy: [{ orderIndex: "asc" }],
        select: {
          id: true,
          orderIndex: true,
          countryCode: true,
          mode: true,
          title: true,
          operator: true,
          departureHub: true,
          arrivalHub: true,
          targetDate: true,
          scheduleText: true,
          bookingLeadTime: true,
          bookingStatus: true,
          pnrCode: true,
          bookingUrl: true,
          criticalWarning: true,
        },
      }),
      prisma.todoTask.findMany({
        where: { tripId },
        orderBy: [{ orderIndex: "asc" }],
        select: {
          id: true,
          title: true,
          windowLabel: true,
          dueDate: true,
          phase: true,
          priority: true,
          status: true,
          linkedUrl: true,
        },
      }),
      prisma.riskAndPlanB.findMany({
        where: { tripId },
        orderBy: [{ severity: "asc" }, { id: "asc" }],
        select: {
          id: true,
          countryCode: true,
          title: true,
          severity: true,
          affectedDates: true,
          affectedStops: true,
          verifiedRule: true,
          builtInMitigation: true,
          planBAction: true,
          planBDeltaEur: true,
          liveCheckUrl: true,
          status: true,
        },
      }),
      prisma.budgetItem.findMany({
        where: { tripId },
        select: {
          plannedEur: true,
          actualPaidEur: true,
          isPaid: true,
        },
      }),
      prisma.mapPin.findMany({
        where: { tripId },
        select: {
          id: true,
          slug: true,
          layer: true,
          name: true,
          lat: true,
          lng: true,
          countryCode: true,
          imageUrl: true,
          priceLabel: true,
          isOffRoute: true,
          status: true,
        },
      }),
    ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;

  const plannedTotalEur =
    budgetItems.length > 0
      ? Math.round(budgetItems.reduce((acc, item) => acc + item.plannedEur, 0) * 100) / 100
      : (activePlan?.baseBudgetEur ?? 0);
  const actualSpentEur =
    Math.round(
      budgetItems.reduce(
        (acc, item) => acc + (item.isPaid && item.actualPaidEur != null ? item.actualPaidEur : 0),
        0,
      ) * 100,
    ) / 100;
  const cashNeededEur = Math.max(0, Math.round((plannedTotalEur - actualSpentEur) * 100) / 100);

  const severityRank: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  const sortedRisks = [...risks].sort(
    (a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9),
  );

  const urgentRoadTodos = todos
    .filter(
      (t) =>
        t.status !== "DONE" &&
        t.status !== "SKIPPED" &&
        (t.phase === "ON_THE_ROAD_T72H" || t.priority === "CRITICAL" || t.priority === "HIGH"),
    )
    .sort((a, b) => (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31"))
    .slice(0, 12)
    .map((t) => ({
      id: t.id,
      title: t.title,
      windowLabel: t.windowLabel,
      dueDate: t.dueDate,
      priority: t.priority,
      status: t.status,
      linkedUrl: t.linkedUrl,
    }));

  return {
    activeTrip: {
      id: activeTrip.id,
      slug: activeTrip.slug,
      title: activeTrip.title,
      homeCurrency: activeTrip.homeCurrency,
    },
    activePlan: activePlan
      ? {
          id: activePlan.id,
          slug: activePlan.slug,
          name: activePlan.name,
          outboundDate: activePlan.outboundDate,
          returnDepartDate: activePlan.returnDepartDate,
          totalNights: activePlan.totalNights,
          indonesiaVisaType: activePlan.indonesiaVisaType,
        }
      : null,
    stages,
    stops,
    days,
    flights: flights.filter((f) => f.bookingStatus !== "SKIPPED"),
    transitLegs,
    todos: urgentRoadTodos,
    risks: sortedRisks,
    mapPins,
    budgetSnapshot: {
      plannedTotalEur,
      actualSpentEur,
      cashNeededEur,
    },
  };
}

export type RoadModeData = Awaited<ReturnType<typeof getRoadModeData>>;
