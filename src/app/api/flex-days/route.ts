import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createFlexDaySchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Lists all FlexDayAllocation options for the active Trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const activeTrip = await getActiveTrip();
    const flexDays = await prisma.flexDayAllocation.findMany({
      where: { tripId: activeTrip.id },
      orderBy: { orderIndex: "asc" },
    });
    return NextResponse.json({ flexDays });
  } catch (error: unknown) {
    console.error("GET /api/flex-days error:", error);
    return NextResponse.json({ error: "Failed to load flex days" }, { status: 500 });
  }
}

/**
 * Creates a user-defined FlexDayAllocation option on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createFlexDaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activeTrip = await getActiveTrip();
    const maxOrder = await prisma.flexDayAllocation.aggregate({
      where: { tripId: activeTrip.id },
      _max: { orderIndex: true },
    });

    const flexDay = await prisma.flexDayAllocation.create({
      data: {
        tripId: activeTrip.id,
        slug: `user-flex-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        title: parsed.data.title,
        countryCode: parsed.data.countryCode.toUpperCase(),
        extraNights: parsed.data.extraNights,
        estimatedEur: parsed.data.estimatedEur,
        windowNote: parsed.data.windowNote,
        whyWorthIt: parsed.data.whyWorthIt,
        isSelected: parsed.data.isSelected,
        mapPinSlug: parsed.data.mapPinSlug ?? null,
        notes: parsed.data.notes ?? null,
        isUserCreated: true,
      },
    });
    return NextResponse.json({ flexDay }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/flex-days error:", error);
    return NextResponse.json({ error: "Failed to create flex day" }, { status: 500 });
  }
}
