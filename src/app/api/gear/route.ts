import { NextResponse } from "next/server";
import { createGearItemSchema } from "@/lib/validations";
import { createGearItem, getGearData } from "@/server/services/gear";

/**
 * Lists all GearItems, Leave-at-Home exclusions, and telemetry for the active Trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const data = await getGearData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("GET /api/gear error:", error);
    return NextResponse.json({ error: "Failed to load one-bag gear data" }, { status: 500 });
  }
}

/**
 * Creates a user-defined GearItem on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createGearItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const item = await createGearItem(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/gear error:", error);
    return NextResponse.json({ error: "Failed to create gear item" }, { status: 500 });
  }
}
