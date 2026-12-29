import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createMapPinSchema } from "@/lib/validations";
import { getMapData } from "@/server/services/map";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Lists all map pins, route legs, stops, and layer counts for the active Trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const data = await getMapData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("GET /api/map/pins error:", error);
    return NextResponse.json({ error: "Failed to load map data" }, { status: 500 });
  }
}

/**
 * Creates a user-defined map pin on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createMapPinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activeTrip = await getActiveTrip();
    const maxOrder = await prisma.mapPin.aggregate({
      where: { tripId: activeTrip.id, layer: parsed.data.layer },
      _max: { orderIndex: true },
    });

    const cleanSlug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);

    const pin = await prisma.mapPin.create({
      data: {
        tripId: activeTrip.id,
        slug: `user-pin-${cleanSlug}-${Date.now().toString(36)}`,
        orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        name: parsed.data.name,
        layer: parsed.data.layer,
        description: parsed.data.description,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        countryCode: parsed.data.countryCode?.toUpperCase() || null,
        styleKey: "custom",
        priceTier: parsed.data.priceTier,
        priceLabel: parsed.data.priceLabel ?? null,
        estimatedEur: parsed.data.estimatedEur ?? null,
        isOffRoute: parsed.data.isOffRoute || parsed.data.layer === "OFF_ROUTE_DETOURS",
        isOptional: parsed.data.isOptional,
        status: parsed.data.status,
        notes: parsed.data.notes ?? null,
        isUserCreated: true,
      },
    });
    return NextResponse.json({ pin }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/map/pins error:", error);
    return NextResponse.json({ error: "Failed to create map pin" }, { status: 500 });
  }
}
