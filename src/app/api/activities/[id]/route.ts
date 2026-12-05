import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateActivitySchema } from "@/lib/validations";

/**
 * Toggles completion or edits fields of a DayActivity.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activity = await prisma.dayActivity.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ activity });
  } catch (error: unknown) {
    console.error("PATCH /api/activities/[id] error:", error);
    return NextResponse.json({ error: "Failed to update activity" }, { status: 500 });
  }
}

/**
 * Deletes a user-created DayActivity.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.dayActivity.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/activities/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete activity" }, { status: 500 });
  }
}
