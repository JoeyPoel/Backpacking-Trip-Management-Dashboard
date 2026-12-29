import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createWishlistItemSchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";
import { getWishlistData } from "@/server/services/wishlist";

/**
 * Lists all shareable wishlist items and summary counts for the active Trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const data = await getWishlistData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("GET /api/wishlist error:", error);
    return NextResponse.json({ error: "Failed to load wishlist" }, { status: 500 });
  }
}

/**
 * Creates a user-defined WishlistItem on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createWishlistItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activeTrip = await getActiveTrip();
    const maxOrder = await prisma.wishlistItem.aggregate({
      where: { tripId: activeTrip.id },
      _max: { orderIndex: true },
    });

    const item = await prisma.wishlistItem.create({
      data: {
        tripId: activeTrip.id,
        slug: `user-wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        title: parsed.data.title,
        priceLabel: parsed.data.priceLabel,
        minEur: parsed.data.minEur,
        maxEur: parsed.data.maxEur,
        retailers: parsed.data.retailers,
        productUrl: parsed.data.productUrl || null,
        specNote: parsed.data.specNote ?? null,
        status: parsed.data.status,
        claimedBy: parsed.data.claimedBy ?? null,
        notes: parsed.data.notes ?? null,
        isUserCreated: true,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/wishlist error:", error);
    return NextResponse.json({ error: "Failed to create wishlist item" }, { status: 500 });
  }
}
