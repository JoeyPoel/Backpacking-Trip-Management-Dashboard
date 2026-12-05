import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Deletes a user-added BookingLink.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.bookingLink.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/links/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete link" }, { status: 500 });
  }
}
