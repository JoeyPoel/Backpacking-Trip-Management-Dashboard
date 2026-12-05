import { NextResponse } from "next/server";
import { deleteTrip } from "@/server/services/trips";

/**
 * Deletes a saved Trip tour (refuses if it is the sole remaining tour).
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await deleteTrip(id);
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("DELETE /api/trips/[id] error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete trip";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
