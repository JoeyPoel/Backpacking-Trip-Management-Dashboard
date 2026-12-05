import { getLinksData } from "@/server/services/domain";
import { LinksClient } from "@/components/links/LinksClient";

export const dynamic = "force-dynamic";

/**
 * Booking Links Directory (`/links`) Server Component.
 */
export default async function LinksPage() {
  const links = await getLinksData();
  return <LinksClient links={links} />;
}
