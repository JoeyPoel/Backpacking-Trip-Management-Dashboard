import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { planSwitchSchema } from "@/lib/validations";
import { setActiveTripPlan } from "@/server/services/dashboard";

/**
 * Lists all configured trip plans (`master-77n` and `alt-73n`).
 */
export async function GET(): Promise<NextResponse> {
  try {
    const plans = await prisma.tripPlan.findMany({ orderBy: { totalNights: "desc" } });
    return NextResponse.json({ plans });
  } catch (error: unknown) {
    console.error("GET /api/plans error:", error);
    return NextResponse.json({ error: "Failed to load trip plans" }, { status: 500 });
  }
}

/**
 * Switches the active TripPlan (`master-77n` vs `alt-73n`).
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
