import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { planSwitchSchema } from "@/lib/validations";
import { setActiveTripPlan } from "@/server/services/dashboard";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Lists all configured trip plans for the active Trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const activeTrip = await getActiveTrip();
    const plans = await prisma.tripPlan.findMany({
      where: { tripId: activeTrip.id },
      orderBy: { totalNights: "desc" },
    });
    return NextResponse.json({ plans });
  } catch (error: unknown) {
    console.error("GET /api/plans error:", error);
    return NextResponse.json({ error: "Failed to load trip plans" }, { status: 500 });
  }
}

/**
 * Switches the active TripPlan within the active Trip.
 */
export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = planSwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const updated = await setActiveTripPlan(parsed.data.slug);
    return NextResponse.json({ plan: updated });
  } catch (error: unknown) {
    console.error("PATCH /api/plans error:", error);
    return NextResponse.json({ error: "Failed to switch trip plan" }, { status: 500 });
  }
}
