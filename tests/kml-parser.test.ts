import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { kmlColorToHex, parseKmlContent } from "@/lib/kml-parser";

describe("KML Parser — SEA 2027 94N No-Flores 10-layer export", () => {
  it("converts KML aabbggrr colors to valid CSS #rrggbb hex strings", () => {
    expect(kmlColorToHex("ff2222e6")).toBe("#e62222");
    expect(kmlColorToHex("ffe8731a")).toBe("#1a73e8");
    expect(kmlColorToHex("ffb0279c")).toBe("#9c27b0");
    expect(kmlColorToHex("ff008cf5")).toBe("#f58c00");
    expect(kmlColorToHex("ff3c8e38")).toBe("#388e3c");
  });

  it("parses all 10 folders, 260 pins, 32 routes, 50 off-route detours, and 27 extras", () => {
    const kmlPath = path.join(
      process.cwd(),
      "public",
      "maps",
      "SEA-2027-Solo-94N-No-Flores-All-In-One.kml",
    );
    expect(fs.existsSync(kmlPath)).toBe(true);

    const xml = fs.readFileSync(kmlPath, "utf8");
    const parsed = parseKmlContent(xml);

    expect(parsed.folders).toHaveLength(10);
    expect(parsed.pins).toHaveLength(260);
    expect(parsed.routeLegs).toHaveLength(32);

    const detours = parsed.pins.filter((p) => p.layer === "OFF_ROUTE_DETOURS");
    expect(detours).toHaveLength(50);

    const extras = parsed.pins.filter((p) => p.layer.startsWith("EXTRA_"));
    expect(extras).toHaveLength(27);

    const mainStops = parsed.pins.filter((p) => p.layer === "MAIN_STOPS");
    expect(mainStops).toHaveLength(38);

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
