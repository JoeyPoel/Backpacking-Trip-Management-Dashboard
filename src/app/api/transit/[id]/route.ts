import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateTransitSchema } from "@/lib/validations";

/**
 * Updates booking status, ticket/PNR code, or notes for a TransitLeg.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateTransitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const transitLeg = await prisma.transitLeg.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ transitLeg });
  } catch (error: unknown) {
    console.error("PATCH /api/transit/[id] error:", error);
    return NextResponse.json({ error: "Failed to update transit leg" }, { status: 500 });
  }
}
