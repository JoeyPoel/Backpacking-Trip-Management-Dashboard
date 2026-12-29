import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches trimmed itinerary data scoped to the active Trip using explicit field projections
 * so unused metadata, timestamps, coordinates, and FX snapshots stay out of the RSC payload.
 */
export async function getItineraryData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [plans, stages, stops, days] = await Promise.all([
    prisma.tripPlan.findMany({
      where: { tripId },
      orderBy: { totalNights: "desc" },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        outboundDate: true,
        returnDepartDate: true,
        returnLandNlDate: true,
        totalNights: true,
        totalDaysDoorToDoor: true,
        baseBudgetEur: true,
        reserveEur: true,
        indonesiaVisaType: true,
        isActive: true,
        notes: true,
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
        orderIndex: true,
        entryDate: true,
        exitDate: true,
        nights: true,
        inclusiveCalendarDays: true,
        visaLimitDays: true,
        arrivalCardName: true,
        arrivalCardWindow: true,
        dailyLivingRateEur: true,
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
        category: true,
        startDate: true,
        endDate: true,
        nights: true,
        timezone: true,
        isBundledNight: true,
        isOptional: true,
        imageUrl: true,
        recommendedHostelsJson: true,
        operationalWarningsJson: true,
        bookingStatus: true,
        bookedHostelName: true,
        bookedConfirmation: true,
        bookedPriceEur: true,
        verificationStatus: true,
        notes: true,
        stage: {
          select: {
            countryCode: true,
          },
        },
      },
    }),
    prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { dayNumber: "asc" },
      select: {
        id: true,
        stopId: true,
        dayNumber: true,
        date: true,
        dayOfWeek: true,
        title: true,
        summary: true,
        countryCode: true,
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
            localCostAmount: true,
            localCurrency: true,
            eurCost: true,
            operationalWarning: true,
            bookingUrl: true,
            isCompleted: true,
            verificationStatus: true,
          },
        },
      },
    }),
  ]);

  const activePlan = plans.find((p) => p.isActive) ?? plans[0] ?? null;
  return {
    activeTrip: {
      slug: activeTrip.slug,
      title: activeTrip.title,
      subtitle: activeTrip.subtitle,
    },
    plans,
    activePlan,
    stages,
    stops,
    days,
  };
}
