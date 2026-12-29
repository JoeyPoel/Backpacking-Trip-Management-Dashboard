import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { kmlColorToHex, parseKmlContent } from "@/lib/kml-parser";

describe("KML Parser — SEA 2027 100N Andaman 10-layer export", () => {
  it("converts KML aabbggrr colors to valid CSS #rrggbb hex strings", () => {
    expect(kmlColorToHex("ff2222e6")).toBe("#e62222");
    expect(kmlColorToHex("ffe8731a")).toBe("#1a73e8");
    expect(kmlColorToHex("ffb0279c")).toBe("#9c27b0");
    expect(kmlColorToHex("ff008cf5")).toBe("#f58c00");
    expect(kmlColorToHex("ff3c8e38")).toBe("#388e3c");
  });

  it("parses all 10 folders, 281 pins, 37 routes, 49 off-route detours, and 30 extras", () => {
    const kmlPath = path.join(
      process.cwd(),
      "public",
      "maps",
      "SEA-2027-Solo-100N-Andaman-All-In-One.kml",
    );
    expect(fs.existsSync(kmlPath)).toBe(true);

    const xml = fs.readFileSync(kmlPath, "utf8");
    const parsed = parseKmlContent(xml);

    expect(parsed.folders).toHaveLength(10);
    expect(parsed.pins).toHaveLength(281);
    expect(parsed.routeLegs).toHaveLength(37);

    const detours = parsed.pins.filter((p) => p.layer === "OFF_ROUTE_DETOURS");
    expect(detours).toHaveLength(49);

    const extras = parsed.pins.filter((p) => p.layer.startsWith("EXTRA_"));
    expect(extras).toHaveLength(30);

    const mainStops = parsed.pins.filter((p) => p.layer === "MAIN_STOPS");
    expect(mainStops).toHaveLength(43);

    const withImages = parsed.pins.filter((p) => Boolean(p.imageUrl));
    expect(withImages.length).toBeGreaterThanOrEqual(160);
    for (const pin of withImages) {
      expect(pin.imageUrl?.startsWith("https://")).toBe(true);
      expect(pin.description).not.toContain("<img");
    }

    // Every pin must have valid lat/lng bounds
    for (const pin of parsed.pins) {
      expect(pin.lat).toBeGreaterThanOrEqual(-15);
      expect(pin.lat).toBeLessThanOrEqual(30);
      expect(pin.lng).toBeGreaterThanOrEqual(90);
      expect(pin.lng).toBeLessThanOrEqual(135);
      expect(pin.slug.length).toBeGreaterThan(2);
    }

    // Every route leg must have valid #rrggbb hex color and >= 2 coords
    for (const leg of parsed.routeLegs) {
      expect(leg.colorHex).toMatch(/^#[0-9a-f]{6}$/);
      expect(leg.coordinates.length).toBeGreaterThanOrEqual(2);
    }
  });
});
