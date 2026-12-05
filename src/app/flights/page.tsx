import { getFlightsAndTransitData } from "@/server/services/flights";
import { FlightsClient } from "@/components/flights/FlightsClient";

export const dynamic = "force-dynamic";

/**
 * Flights & Transit Hub (`/flights`) Server Component.
 */
export default async function FlightsPage() {
  const data = await getFlightsAndTransitData();
  return <FlightsClient data={data} />;
}
