import { getGearData } from "@/server/services/gear";
import { GearClient } from "@/components/gear/GearClient";

export const dynamic = "force-dynamic";

/**
 * One-Bag Gear, Packing & Shopping Manager (`/gear`) Server Component.
 */
export default async function GearPage() {
  const data = await getGearData();
  return <GearClient data={data} />;
}
