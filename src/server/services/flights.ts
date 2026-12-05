import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches intercontinental options, regional core flights, bypass flights, and ground/marine transit legs for the active Trip.
 */
export async function getFlightsAndTransitData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [flights, transitLegs] = await Promise.all([
    prisma.flight.findMany({
      where: { tripId },
      orderBy: [{ scope: "asc" }, { targetDate: "asc" }],
    }),
    prisma.transitLeg.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    }),
  ]);

  return { activeTrip, flights, transitLegs };
}
