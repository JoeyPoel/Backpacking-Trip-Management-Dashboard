import { WishlistClient } from "@/components/wishlist/WishlistClient";
import { getWishlistData } from "@/server/services/wishlist";

export const dynamic = "force-dynamic";

/**
 * Shareable Dutch Verlanglijstje (Wishlist) page.
 */
export default async function WishlistPage() {
  const data = await getWishlistData();
  return <WishlistClient data={data} />;
}
