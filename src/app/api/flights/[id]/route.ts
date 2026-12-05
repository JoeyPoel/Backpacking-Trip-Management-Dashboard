import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateFlightSchema } from "@/lib/validations";

/**
 * Updates booking status, PNR confirmation code, paid EUR, or notes for a Flight.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateFlightSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const flight = await prisma.flight.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ flight });
  } catch (error: unknown) {
    console.error("PATCH /api/flights/[id] error:", error);
    return NextResponse.json({ error: "Failed to update flight" }, { status: 500 });
  }
}
