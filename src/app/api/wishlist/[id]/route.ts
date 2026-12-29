import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateWishlistItemSchema } from "@/lib/validations";

/**
 * Updates claim status, giver name, product URL, or notes on a WishlistItem.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateWishlistItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const item = await prisma.wishlistItem.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.productUrl !== undefined
          ? { productUrl: parsed.data.productUrl || null }
          : {}),
      },
    });
    return NextResponse.json({ item });
  } catch (error: unknown) {
    console.error("PATCH /api/wishlist/[id] error:", error);
    return NextResponse.json({ error: "Failed to update wishlist item" }, { status: 500 });
  }
}

/**
 * Deletes a WishlistItem.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.wishlistItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/wishlist/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete wishlist item" }, { status: 500 });
  }
}
