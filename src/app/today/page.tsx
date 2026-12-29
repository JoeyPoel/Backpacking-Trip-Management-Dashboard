import { RoadModeClient } from "@/components/road/RoadModeClient";
import { getRoadModeData } from "@/server/services/road";

export const dynamic = "force-dynamic";

/**
 * Mobile-first On-the-Road Companion (`/today`) with one-tap plan pivots,
 * quick local-currency expense logging, Plan B / SOS drawer, and offline pocket cache.
 */
export default async function TodayRoadPage() {
  const data = await getRoadModeData();
  return <RoadModeClient initialData={data} />;
}
