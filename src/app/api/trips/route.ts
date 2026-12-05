import { NextResponse } from "next/server";
import { listTripsWithCounts } from "@/server/services/trips";

/**
 * Lists all saved Trip tours with counts of stages, stops, days, flights, tasks, and budget items.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const trips = await listTripsWithCounts();
    return NextResponse.json({ trips });
  } catch (error: unknown) {
    console.error("GET /api/trips error:", error);
    return NextResponse.json({ error: "Failed to list saved tours" }, { status: 500 });
  }
}
