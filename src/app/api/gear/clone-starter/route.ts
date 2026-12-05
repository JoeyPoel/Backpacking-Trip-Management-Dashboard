import { NextResponse } from "next/server";
import { cloneStarterKitToActiveTrip } from "@/server/services/gear";

/**
 * Populates the active Trip with the flagship 29-item 40L One-Bag Starter Kit & 6 exclusions.
 */
export async function POST(): Promise<NextResponse> {
  try {
    const data = await cloneStarterKitToActiveTrip();
    return NextResponse.json(data, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/gear/clone-starter error:", error);
    return NextResponse.json({ error: "Failed to load 40L starter kit" }, { status: 500 });
  }
}
