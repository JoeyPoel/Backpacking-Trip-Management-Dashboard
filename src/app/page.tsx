import { getDashboardData } from "@/server/services/dashboard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

/**
 * Command Dashboard (`/`) Server Component fetching authoritative trip state.
 */
export default async function DashboardPage() {
  const data = await getDashboardData();
  return <DashboardClient data={data} />;
}
