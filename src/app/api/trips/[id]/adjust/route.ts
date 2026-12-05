import { NextResponse } from "next/server";
import { tripAdjustSchema } from "@/lib/trip-import-schema";
import { adjustTripPayload } from "@/server/services/trips";

/**
 * Applies a non-destructive AI adjustment patch (`tripAdjustSchema`) to an existing Trip tour.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = tripAdjustSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid trip adjustment patch payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const result = await adjustTripPayload(id, parsed.data);
    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("PATCH /api/trips/[id]/adjust error:", error);
    const message = error instanceof Error ? error.message : "Failed to adjust trip";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
