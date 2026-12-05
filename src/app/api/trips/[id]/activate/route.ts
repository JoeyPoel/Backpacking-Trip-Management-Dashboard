import { NextResponse } from "next/server";
import { activateTrip } from "@/server/services/trips";

/**
 * Switches the globally active Trip tour by Trip ID.
 */
export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const trip = await activateTrip(id);
    return NextResponse.json({ trip });
  } catch (error: unknown) {
    console.error("PATCH /api/trips/[id]/activate error:", error);
    const message = error instanceof Error ? error.message : "Failed to activate trip";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
