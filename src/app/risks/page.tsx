import { getRisksData } from "@/server/services/domain";
import { RisksClient } from "@/components/risks/RisksClient";

export const dynamic = "force-dynamic";

/**
 * Risks, Closures & Plan B Center (`/risks`) Server Component.
 */
export default async function RisksPage() {
  const data = await getRisksData();
  return <RisksClient data={data} />;
}
