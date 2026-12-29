import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Loads all map pins, transport polylines, and per-layer counts for the active Trip.
 */
export async function getMapData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [pins, routeLegs, stops] = await Promise.all([
    prisma.mapPin.findMany({
      where: { tripId },
      orderBy: [{ layer: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.mapRouteLeg.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    }),
    prisma.itineraryStop.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        location: true,
        startDate: true,
        endDate: true,
        nights: true,
        lat: true,
        lng: true,
        isOptional: true,
      },
    }),
  ]);

  const layerCounts: Record<string, number> = {};
  for (const pin of pins) {
    layerCounts[pin.layer] = (layerCounts[pin.layer] ?? 0) + 1;
  }
  layerCounts.TRANSPORT_LINES = routeLegs.length;

  const countries = Array.from(
    new Set(pins.map((p) => p.countryCode).filter((c): c is string => Boolean(c))),
  ).sort();

  const summary = {
    totalPins: pins.length,
    totalRouteLegs: routeLegs.length,
    detourCount: pins.filter((p) => p.layer === "OFF_ROUTE_DETOURS").length,
    extraCount: pins.filter((p) => p.layer.startsWith("EXTRA_")).length,
    visitedCount: pins.filter((p) => p.status === "VISITED").length,
    wishlistCount: pins.filter((p) => p.status === "WISHLIST").length,
    countries,
    layerCounts,
  };

  return {
    activeTrip,
    pins,
    routeLegs: routeLegs.map((leg) => {
      let coordinates: Array<[number, number]> = [];
      try {
        const parsed: unknown = JSON.parse(leg.coordinatesJson);
        if (Array.isArray(parsed)) {
          coordinates = parsed as Array<[number, number]>;
        }
      } catch (error: unknown) {
        console.error(`Failed to parse coordinatesJson for route leg ${leg.slug}:`, error);
      }
      return {
        id: leg.id,
        slug: leg.slug,
        orderIndex: leg.orderIndex,
        name: leg.name,
        description: leg.description,
        mode: leg.mode,
        colorHex: leg.colorHex,
        width: leg.width,
        coordinates,
      };
    }),
    stops,
    summary,
  };
}

/**
 * Loads lightweight map data for `/map` SSR without serializing route polyline coordinate arrays.
 * Preserves full `getMapData()` for API consumers (`GET /api/map/pins`).
 */
export async function getMapPageData() {
  const activeTrip = await getActiveTrip();
  const tripId = activeTrip.id;

  const [pins, totalRouteLegs] = await Promise.all([
    prisma.mapPin.findMany({
      where: { tripId },
      orderBy: [{ layer: "asc" }, { orderIndex: "asc" }],
      select: {
        id: true,
        slug: true,
        orderIndex: true,
        layer: true,
        name: true,
        description: true,
        lat: true,
        lng: true,
        countryCode: true,
        imageUrl: true,
        priceTier: true,
        priceLabel: true,
        estimatedEur: true,
        isOffRoute: true,
        isOptional: true,
        status: true,
        notes: true,
        isUserCreated: true,
      },
    }),
    prisma.mapRouteLeg.count({ where: { tripId } }),
  ]);

  const layerCounts: Record<string, number> = {};
  for (const pin of pins) {
    layerCounts[pin.layer] = (layerCounts[pin.layer] ?? 0) + 1;
  }
  layerCounts.TRANSPORT_LINES = totalRouteLegs;

  const countries = Array.from(
    new Set(pins.map((p) => p.countryCode).filter((c): c is string => Boolean(c))),
  ).sort();

  const summary = {
    totalPins: pins.length,
    totalRouteLegs,
    detourCount: pins.filter((p) => p.layer === "OFF_ROUTE_DETOURS").length,
    extraCount: pins.filter((p) => p.layer.startsWith("EXTRA_")).length,
    visitedCount: pins.filter((p) => p.status === "VISITED").length,
    wishlistCount: pins.filter((p) => p.status === "WISHLIST").length,
    countries,
    layerCounts,
  };

  return {
    activeTrip: {
      id: activeTrip.id,
      title: activeTrip.title,
      slug: activeTrip.slug,
    },
    pins,
    routeLegCount: totalRouteLegs,
    summary,
  };
}

/**
 * Returns lightweight map counts for the Command Dashboard overview card.
 */
export async function getMapSummaryForTrip(tripId: string) {
  const [totalPins, totalRouteLegs, detourCount, extraCount, visitedCount] = await Promise.all([
    prisma.mapPin.count({ where: { tripId } }),
    prisma.mapRouteLeg.count({ where: { tripId } }),
    prisma.mapPin.count({ where: { tripId, layer: "OFF_ROUTE_DETOURS" } }),
    prisma.mapPin.count({
      where: {
        tripId,
        layer: { in: ["EXTRA_SLEEPS", "EXTRA_FEARS", "EXTRA_OCEAN", "EXTRA_CULTURE"] },
      },
    }),
    prisma.mapPin.count({ where: { tripId, status: "VISITED" } }),
  ]);

  return { totalPins, totalRouteLegs, detourCount, extraCount, visitedCount };
}
