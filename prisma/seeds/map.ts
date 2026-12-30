import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { parseKmlContent, type MapLayerKeyValue } from "../../src/lib/kml-parser";

const SUPPLEMENTARY_LAYERS = new Set<MapLayerKeyValue>([
  "OFF_ROUTE_DETOURS",
  "EXTRA_SLEEPS",
  "EXTRA_FEARS",
  "EXTRA_OCEAN",
  "EXTRA_CULTURE",
]);

/**
 * Seeds the authoritative Final Adjusted spine (`SEA-2027-Solo-100N-Final-Adjusted.kml`:
 * 93 pins + 20 route legs) merged with the supplementary Folders 06–10 from
 * `SEA-2027-Solo-100N-Andaman-All-In-One.kml` (49 off-route detours + 30 extraordinary
 * experiences = 79 pins), producing 172 total MapPin records and 20 MapRouteLeg polylines.
 */
export async function seedMapFromKml(prisma: PrismaClient, tripId: string): Promise<{
  pins: number;
  routes: number;
}> {
  const spinePath = path.join(
    process.cwd(),
    "public",
    "maps",
    "SEA-2027-Solo-100N-Final-Adjusted.kml",
  );
  const supplementaryPath = path.join(
    process.cwd(),
    "public",
    "maps",
    "SEA-2027-Solo-100N-Andaman-All-In-One.kml",
  );

  const spineParsed = parseKmlContent(fs.readFileSync(spinePath, "utf-8"));
  const suppParsed = parseKmlContent(fs.readFileSync(supplementaryPath, "utf-8"));
  const supplementaryPins = suppParsed.pins.filter((p) => SUPPLEMENTARY_LAYERS.has(p.layer));

  // Combine spine + supplementary pins with deduplicated slugs and sequential orderIndex
  const seenSlugs = new Set<string>();
  const combinedPins = [...spineParsed.pins, ...supplementaryPins].map((p, idx) => {
    let slug = p.slug;
    let dup = 2;
    while (seenSlugs.has(slug)) {
      slug = `${p.slug}-${dup}`;
      dup += 1;
    }
    seenSlugs.add(slug);
    return {
      ...p,
      slug,
      orderIndex: idx + 1,
    };
  });

  // Batch replace seeded (non-user-created) map features
  await prisma.mapPin.deleteMany({ where: { tripId, isUserCreated: false } });
  await prisma.mapRouteLeg.deleteMany({ where: { tripId } });

  await prisma.mapPin.createMany({
    data: combinedPins.map((p) => ({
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
    data: spineParsed.routeLegs.map((r) => ({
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

  return { pins: combinedPins.length, routes: spineParsed.routeLegs.length };
}
