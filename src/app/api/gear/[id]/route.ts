import { NextResponse } from "next/server";
import { updateGearItemSchema } from "@/lib/validations";
import { deleteGearItem, updateGearItem } from "@/server/services/gear";

/**
 * Updates status, wornOnTransit, dimensions/weight, paid cost, product links, or image on a GearItem.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateGearItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const item = await updateGearItem(id, parsed.data);
    return NextResponse.json({ item });
  } catch (error: unknown) {
    console.error("PATCH /api/gear/[id] error:", error);
    return NextResponse.json({ error: "Failed to update gear item" }, { status: 500 });
  }
}

/**
 * Deletes a GearItem by ID.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await deleteGearItem(id);
    return NextResponse.json({ deletedId: id });
  } catch (error: unknown) {
    console.error("DELETE /api/gear/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete gear item" }, { status: 500 });
  }
}
