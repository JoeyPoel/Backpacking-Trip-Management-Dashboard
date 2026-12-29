import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateMapPinSchema } from "@/lib/validations";

/**
 * Updates status, price tier, description, or notes on a MapPin.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateMapPinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const pin = await prisma.mapPin.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ pin });
  } catch (error: unknown) {
    console.error("PATCH /api/map/pins/[id] error:", error);
    return NextResponse.json({ error: "Failed to update map pin" }, { status: 500 });
  }
}

/**
 * Deletes a MapPin.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.mapPin.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/map/pins/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete map pin" }, { status: 500 });
  }
}
