import { getItineraryData } from "@/server/services/itinerary";
import { ItineraryClient } from "@/components/itinerary/ItineraryClient";

export const dynamic = "force-dynamic";

/**
 * Master Itinerary (`/itinerary`) Server Component.
 */
export default async function ItineraryPage() {
  const data = await getItineraryData();
  return <ItineraryClient data={data} />;
}
