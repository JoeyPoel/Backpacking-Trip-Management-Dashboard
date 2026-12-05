import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createActivitySchema } from "@/lib/validations";

/**
 * Creates a user-added DayActivity on a specific ItineraryDay.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const maxOrder = await prisma.dayActivity.aggregate({
      where: { dayId: parsed.data.dayId },
      _max: { orderIndex: true },
    });

    const activity = await prisma.dayActivity.create({
      data: {
        slug: `user-act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dayId: parsed.data.dayId,
        orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        timeSlot: parsed.data.timeSlot || null,
        title: parsed.data.title,
        category: parsed.data.category,
        localCostAmount: parsed.data.localCostAmount ?? null,
        localCurrency: parsed.data.localCurrency ?? null,
        eurCost: parsed.data.eurCost ?? null,
        operationalWarning: parsed.data.operationalWarning || null,
        bookingUrl: parsed.data.bookingUrl || null,
        notes: parsed.data.notes || null,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ activity }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/activities error:", error);
    return NextResponse.json({ error: "Failed to create activity" }, { status: 500 });
  }
}
