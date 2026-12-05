import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createStopSchema } from "@/lib/validations";

/**
 * Creates a user-defined custom ItineraryStop.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createStopSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const maxOrder = await prisma.itineraryStop.aggregate({ _max: { orderIndex: true } });
    const nextOrder = (maxOrder._max.orderIndex ?? 29) + 1;
    const slug = `user-stop-${Date.now()}`;

    const stop = await prisma.itineraryStop.create({
      data: {
        slug,
        stageId: parsed.data.stageId,
        orderIndex: nextOrder,
        title: parsed.data.title,
        location: parsed.data.location,
        category: parsed.data.category,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        nights: parsed.data.nights,
        nights73: parsed.data.nights,
        timezone: parsed.data.timezone,
        recommendedHostelsJson: "[]",
        priceRangeNote: parsed.data.priceRangeNote,
        operationalWarningsJson: "[]",
        notes: parsed.data.notes ?? null,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ stop }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/stops error:", error);
    return NextResponse.json({ error: "Failed to create stop" }, { status: 500 });
  }
}
