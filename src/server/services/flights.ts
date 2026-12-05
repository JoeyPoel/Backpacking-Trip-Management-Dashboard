import { prisma } from "@/lib/prisma";

/**
 * Fetches all intercontinental options, regional core flights, bypass flights, and ground/marine transit legs.
 */
export async function getFlightsAndTransitData() {
  const [flights, transitLegs] = await Promise.all([
    prisma.flight.findMany({ orderBy: [{ scope: "asc" }, { targetDate: "asc" }] }),
    prisma.transitLeg.findMany({ orderBy: { orderIndex: "asc" } }),
  ]);

  return { flights, transitLegs };
}
