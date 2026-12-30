import { PacingClient } from "@/components/pacing/PacingClient";
import { getPacingData } from "@/server/services/pacing";

export const dynamic = "force-dynamic";

/**
 * Nights & Travel Pacing page (`/pacing`) showing nights per stop and daily transit hours at a glance.
 */
export default async function PacingPage() {
  const data = await getPacingData();
  return <PacingClient data={data} />;
}
