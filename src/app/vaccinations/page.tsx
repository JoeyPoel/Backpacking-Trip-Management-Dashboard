import { VaccinationsClient } from "@/components/vaccinations/VaccinationsClient";
import { getVaccinationsData } from "@/server/services/vaccinations";

export const dynamic = "force-dynamic";

/**
 * Dedicated Vaccinations & Dutch Travel Health page (`/vaccinations`).
 */
export default async function VaccinationsPage() {
  const data = await getVaccinationsData();
  return <VaccinationsClient data={data} />;
}
