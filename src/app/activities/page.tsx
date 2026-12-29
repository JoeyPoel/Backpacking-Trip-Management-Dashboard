import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { getAllActivitiesData } from "@/server/services/activities";

export const dynamic = "force-dynamic";

/**
 * Dedicated All Activities Hub (`/activities`) uniting scheduled itinerary activities
 * and KML route spots & extraordinary experiences with verified Wikimedia photography.
 */
export default async function ActivitiesPage() {
  const data = await getAllActivitiesData();
  return <ActivitiesClient initialData={data} />;
}
