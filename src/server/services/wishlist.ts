import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches shareable Dutch wishlist items and aggregate claim/received stats for the active Trip.
 */
export async function getWishlistData() {
  const activeTrip = await getActiveTrip();
  const items = await prisma.wishlistItem.findMany({
    where: { tripId: activeTrip.id },
    orderBy: { orderIndex: "asc" },
  });

  const claimedCount = items.filter((i) => i.status === "CLAIMED").length;
  const receivedCount = items.filter((i) => i.status === "RECEIVED").length;
  const availableCount = items.filter((i) => i.status === "AVAILABLE").length;
  const minTotalEur = items.reduce((acc, i) => acc + i.minEur, 0);
  const maxTotalEur = items.reduce((acc, i) => acc + i.maxEur, 0);

  return {
    activeTrip,
    items,
    summary: {
      totalItems: items.length,
      availableCount,
      claimedCount,
      receivedCount,
      minTotalEur: Math.round(minTotalEur * 100) / 100,
      maxTotalEur: Math.round(maxTotalEur * 100) / 100,
    },
  };
}

/**
 * Returns compact wishlist progress metrics for the Command Dashboard.
 */
export async function getWishlistSummaryForTrip(tripId: string) {
  const [totalItems, claimedCount, receivedCount] = await Promise.all([
    prisma.wishlistItem.count({ where: { tripId } }),
    prisma.wishlistItem.count({ where: { tripId, status: "CLAIMED" } }),
    prisma.wishlistItem.count({ where: { tripId, status: "RECEIVED" } }),
  ]);

  return { totalItems, claimedCount, receivedCount };
}
