import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { parseKmlContent } from "../../src/lib/kml-parser";

/**
 * Reads `public/maps/SEA-2027-Solo-100N-Andaman-All-In-One.kml` and batch-seeds all
 * 281 MapPin records and 37 MapRouteLeg polylines (318 total features across 10 layers).
 */
export async function seedMapFromKml(prisma: PrismaClient, tripId: string): Promise<{
  pins: number;
  routes: number;
}> {
  const kmlPath = path.join(
    process.cwd(),
    "public",
    "maps",
    "SEA-2027-Solo-100N-Andaman-All-In-One.kml",
  );
  const kmlXml = fs.readFileSync(kmlPath, "utf-8");
  const parsed = parseKmlContent(kmlXml);

  // Batch replace seeded (non-user-created) map features for fast Supabase seeding
  await prisma.mapPin.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.mapRouteLeg.deleteMany({ where: { tripId } });

  await prisma.mapPin.createMany({
    data: parsed.pins.map((p) => ({
      tripId,
      slug: p.slug,
      orderIndex: p.orderIndex,
      layer: p.layer,
      name: p.name,
      description: p.description,
      lat: p.lat,
      lng: p.lng,
      countryCode: p.countryCode,
      styleKey: p.styleKey,
      imageUrl: p.imageUrl,
      priceTier: p.priceTier,
      priceLabel: p.priceLabel,
      estimatedEur: p.estimatedEur,
      isOffRoute: p.isOffRoute,
      isOptional: p.isOptional,
      status: p.isOffRoute ? "WISHLIST" : "PLANNED",
      isUserCreated: false,
    })),
    skipDuplicates: true,
  });

  await prisma.mapRouteLeg.createMany({
    data: parsed.routeLegs.map((r) => ({
      tripId,
      slug: r.slug,
      orderIndex: r.orderIndex,
      name: r.name,
      description: r.description,
      mode: r.mode,
      colorHex: r.colorHex,
      width: r.width,
      coordinatesJson: JSON.stringify(r.coordinates),
    })),
    skipDuplicates: true,
  });

  return { pins: parsed.pins.length, routes: parsed.routeLegs.length };
}
