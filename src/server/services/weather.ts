import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Fetches historical route weather segments and storm checkpoints for the active Trip.
 */
export async function getWeatherData() {
  const activeTrip = await getActiveTrip();
  const segments = await prisma.weatherSegment.findMany({
    where: { tripId: activeTrip.id },
    orderBy: { orderIndex: "asc" },
  });

  const checkpoints = segments.filter((s) => s.isCheckpoint);
  const drySegments = segments.filter((s) => s.rainLevel === "VERY_LOW").length;
  const highRainSegments = segments.filter(
    (s) => s.rainLevel === "HIGH" || s.rainLevel === "STORM_RISK",
  ).length;
  const minTempC = segments.length > 0 ? Math.min(...segments.map((s) => s.tempLowC)) : 0;
  const maxTempC = segments.length > 0 ? Math.max(...segments.map((s) => s.tempHighC)) : 0;

  return {
    activeTrip,
    segments,
    checkpoints,
    summary: {
      totalSegments: segments.length,
      drySegments,
      highRainSegments,
      checkpointCount: checkpoints.length,
      minTempC,
      maxTempC,
      stormWindow: checkpoints[0]?.dateRangeLabel ?? null,
    },
  };
}

/**
 * Returns compact weather summary for the Command Dashboard checkpoint strip.
 */
export async function getWeatherSummaryForTrip(tripId: string) {
  const segments = await prisma.weatherSegment.findMany({
    where: { tripId },
    orderBy: { orderIndex: "asc" },
  });
  const checkpoint = segments.find((s) => s.isCheckpoint) ?? null;
  const drySegments = segments.filter((s) => s.rainLevel === "VERY_LOW").length;

  return {
    totalSegments: segments.length,
    drySegments,
    checkpoint,
  };
}
