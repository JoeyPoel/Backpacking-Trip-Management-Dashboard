import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Loads extraordinary experiences (Folders 07–10), off-route detours (Folder 06),
 * and toggleable flex-day allocations for the active Trip.
 */
export async function getExtrasData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [extraPins, detourPins, flexDays, plans] = await Promise.all([
    prisma.mapPin.findMany({
      where: {
        tripId,
        layer: { in: ["EXTRA_SLEEPS", "EXTRA_FEARS", "EXTRA_OCEAN", "EXTRA_CULTURE"] },
      },
      orderBy: [{ layer: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.mapPin.findMany({
      where: { tripId, layer: "OFF_ROUTE_DETOURS" },
      orderBy: [{ countryCode: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.flexDayAllocation.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    }),
    prisma.tripPlan.findMany({
      where: { tripId },
      orderBy: { totalNights: "desc" },
    }),
  ]);

  const selectedFlexNights = flexDays
    .filter((f) => f.isSelected)
    .reduce((acc, f) => acc + f.extraNights, 0);
  const selectedFlexEur = flexDays
    .filter((f) => f.isSelected)
    .reduce((acc, f) => acc + f.estimatedEur, 0);

  return {
    activeTrip,
    activePlan: plans.find((p) => p.isActive) ?? plans[0] ?? null,
    extraPins,
    detourPins,
    flexDays,
    summary: {
      extraCount: extraPins.length,
      detourCount: detourPins.length,
      sleepsCount: extraPins.filter((p) => p.layer === "EXTRA_SLEEPS").length,
      fearsCount: extraPins.filter((p) => p.layer === "EXTRA_FEARS").length,
      oceanCount: extraPins.filter((p) => p.layer === "EXTRA_OCEAN").length,
      cultureCount: extraPins.filter((p) => p.layer === "EXTRA_CULTURE").length,
      flexCount: flexDays.length,
      selectedFlexNights,
      selectedFlexEur: Math.round(selectedFlexEur * 100) / 100,
    },
  };
}
