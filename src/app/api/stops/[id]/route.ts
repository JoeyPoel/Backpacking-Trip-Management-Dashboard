import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stopUpdateSchema } from "@/lib/validations";

/**
 * Updates booked accommodation details, booking status, confirmation code, or notes on an ItineraryStop.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = stopUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const stop = await prisma.itineraryStop.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ stop });
  } catch (error: unknown) {
    console.error("PATCH /api/stops/[id] error:", error);
    return NextResponse.json({ error: "Failed to update stop" }, { status: 500 });
  }
}
