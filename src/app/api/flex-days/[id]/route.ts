import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateFlexDaySchema } from "@/lib/validations";

/**
 * Updates selection, nights, estimated cost, or notes on a FlexDayAllocation.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateFlexDaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const flexDay = await prisma.flexDayAllocation.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ flexDay });
  } catch (error: unknown) {
    console.error("PATCH /api/flex-days/[id] error:", error);
    return NextResponse.json({ error: "Failed to update flex day" }, { status: 500 });
  }
}

/**
 * Deletes a FlexDayAllocation.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.flexDayAllocation.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/flex-days/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete flex day" }, { status: 500 });
  }
}
