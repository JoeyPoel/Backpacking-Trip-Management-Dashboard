import { Suspense } from "react";
import { MapClient } from "@/components/map/MapClient";
import { getMapPageData } from "@/server/services/map";

export const dynamic = "force-dynamic";

/**
 * Embedded Google My Maps & Synced Pin Tracker page rendering all KML pins, routes, off-route detours, and extras.
 */
export default async function MapPage() {
  const data = await getMapPageData();
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-stone-500">Loading map...</div>}>
      <MapClient initialData={data} />
    </Suspense>
  );
}
