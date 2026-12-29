import { describe, expect, it } from "vitest";
import {
  DEFAULT_MY_MAPS_MID,
  buildDirectionsUrl,
  buildMyMapsEmbedUrl,
  buildMyMapsViewerUrl,
  buildSpotEmbedUrl,
  distanceKm,
  extractMyMapsMid,
} from "@/lib/map-links";

describe("Map link helpers & Haversine distance", () => {
  it("extracts Google My Maps mid from raw ID, URLs, and iframe snippets", () => {
    expect(extractMyMapsMid(DEFAULT_MY_MAPS_MID)).toBe(DEFAULT_MY_MAPS_MID);
    expect(
      extractMyMapsMid(
        `https://www.google.com/maps/d/u/0/embed?mid=${DEFAULT_MY_MAPS_MID}&ehbc=2E312F`,
      ),
    ).toBe(DEFAULT_MY_MAPS_MID);
    expect(
      extractMyMapsMid(
        `<iframe src="https://www.google.com/maps/d/viewer?mid=${DEFAULT_MY_MAPS_MID}" width="640"></iframe>`,
      ),
    ).toBe(DEFAULT_MY_MAPS_MID);
    expect(extractMyMapsMid("not valid")).toBeNull();
  });

  it("builds public My Maps URLs without /u/0/ account index bugs", () => {
    const embed = buildMyMapsEmbedUrl(DEFAULT_MY_MAPS_MID);
    expect(embed).toBe(
      `https://www.google.com/maps/d/embed?mid=${DEFAULT_MY_MAPS_MID}&ehbc=2E312F`,
    );
    expect(embed).not.toContain("/u/0/");

    const centered = buildMyMapsEmbedUrl(DEFAULT_MY_MAPS_MID, {
      lat: 8.011,
      lng: 98.838,
      zoom: 11,
    });
    expect(centered).toContain("&ll=8.01100,98.83800&z=11");

    const viewer = buildMyMapsViewerUrl(DEFAULT_MY_MAPS_MID);
    expect(viewer).toBe(`https://www.google.com/maps/d/viewer?mid=${DEFAULT_MY_MAPS_MID}`);
  });

  it("builds street-level spot embed and directions URLs", () => {
    const spot = buildSpotEmbedUrl({ lat: 13.7563, lng: 100.5018, label: "Bangkok" });
    expect(spot).toContain("maps.google.com/maps?q=13.756300%2C100.501800");
    expect(spot).toContain("output=embed");

    const dir = buildDirectionsUrl({ address: "Khao San Road, Bangkok" });
    expect(dir).toContain("google.com/maps/dir/?api=1&destination=Khao%20San%20Road%2C%20Bangkok");
  });

  it("computes accurate Haversine distances in km", () => {
    expect(distanceKm(13.7563, 100.5018, 13.7563, 100.5018)).toBe(0);
    const bkkToKanch = distanceKm(13.7563, 100.5018, 14.0228, 99.5328);
    expect(bkkToKanch).toBeGreaterThan(100);
    expect(bkkToKanch).toBeLessThan(120);
  });
});
