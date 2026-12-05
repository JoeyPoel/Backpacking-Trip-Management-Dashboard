import { getItineraryData } from "@/server/services/itinerary";
import { ItineraryClient } from "@/components/itinerary/ItineraryClient";

export const dynamic = "force-dynamic";

/**
 * Master Itinerary (`/itinerary`) Server Component supporting `?country=`, `?stop=`, and `?view=` params.
 */
export default async function ItineraryPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; stop?: string; view?: string }>;
}) {
  const params = await searchParams;
  const data = await getItineraryData();
  return (
    <ItineraryClient
      data={data}
      initialCountry={params.country}
      initialStopSlug={params.stop}
      initialView={params.view}
    />
  );
}
