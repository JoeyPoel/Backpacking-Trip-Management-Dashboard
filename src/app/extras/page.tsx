import { ExtrasClient } from "@/components/extras/ExtrasClient";
import { getExtrasData } from "@/server/services/extras";

export const dynamic = "force-dynamic";

/**
 * Extras, Off-Route Detours & Extra Flex Days Planner page.
 */
export default async function ExtrasPage() {
  const data = await getExtrasData();
  return <ExtrasClient data={data} />;
}
