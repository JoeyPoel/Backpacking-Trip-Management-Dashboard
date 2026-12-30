import { describe, expect, it } from "vitest";
import {
  buildPacingModel,
  classifyTravelLoad,
  formatDurationLabel,
  parseDurationHours,
} from "@/lib/pacing";
import { prisma } from "@/lib/prisma";

describe("Pacing duration parser & load classifier", () => {
  it("parses clock ranges including overnight wrap", () => {
    expect(parseDurationHours("17:25 → 20:20")).toEqual({
      hours: 2.9,
      label: "2.9h",
      isOvernight: false,
    });
    expect(parseDurationHours("08:00 → 09:30")).toEqual({
      hours: 1.5,
      label: "1.5h",
      isOvernight: false,
    });
    expect(parseDurationHours("20:52 → 06:23 AM")).toEqual({
      hours: 9.5,
      label: "9.5h",
      isOvernight: true,
    });
    expect(parseDurationHours("14:59 → 19:35 (UPDATED GAPEKA!)")).toEqual({
      hours: 4.6,
      label: "4.6h",
      isOvernight: false,
    });
  });

  it("sums multi-leg '+' descriptions and ignores timezone jump markers", () => {
    expect(parseDurationHours("10:50 → 17:30 + 2h driver")).toEqual({
      hours: 8.7,
      label: "8.7h",
      isOvernight: false,
    });
    expect(parseDurationHours("18:20 → 05:23–05:47 AM + 1h local train")).toEqual({
      hours: 12.1,
      label: "12.1h",
      isOvernight: true,
    });
    expect(parseDurationHours("1h ferry (+1h WITA) + 4h shuttle")).toEqual({
      hours: 5,
      label: "5h",
      isOvernight: false,
    });
  });

  it("parses ranges, minutes, and compound hours", () => {
    expect(parseDurationHours("~5–6h combined")).toEqual({
      hours: 5.5,
      label: "5.5h",
      isOvernight: false,
    });
    expect(parseDurationHours("36m direct")).toEqual({
      hours: 0.6,
      label: "36m",
      isOvernight: false,
    });
    expect(parseDurationHours("Sat Sep 25 · 12:40 → 13:50 (1h 10m direct)")).toEqual({
      hours: 1.2,
      label: "1.2h",
      isOvernight: false,
    });
    expect(formatDurationLabel(0.5)).toBe("30m");
    expect(formatDurationLabel(4)).toBe("4h");
  });

  it("classifies travel load tiers accurately", () => {
    expect(classifyTravelLoad(0, false, false)).toBe("STAY");
    expect(classifyTravelLoad(2.5, true, false)).toBe("LIGHT");
    expect(classifyTravelLoad(4.6, true, false)).toBe("MODERATE");
    expect(classifyTravelLoad(8.7, true, false)).toBe("HEAVY");
    expect(classifyTravelLoad(9.5, true, true)).toBe("OVERNIGHT");
  });

  it("builds a sane pacing model against the real seeded 100-night trip", async () => {
    const trip = await prisma.trip.findUnique({ where: { slug: "sea-2027-solo" } });
    expect(trip).not.toBeNull();
    const tripId = trip!.id;

    const [stages, stops, days, flights, transitLegs] = await Promise.all([
      prisma.countryStage.findMany({ where: { tripId }, orderBy: { orderIndex: "asc" } }),
      prisma.itineraryStop.findMany({
        where: { tripId },
        orderBy: { orderIndex: "asc" },
        include: { stage: { select: { countryCode: true } } },
      }),
      prisma.itineraryDay.findMany({
        where: { tripId },
        orderBy: { dayNumber: "asc" },
        include: { activities: { orderBy: { orderIndex: "asc" } } },
      }),
      prisma.flight.findMany({ where: { tripId }, orderBy: { targetDate: "asc" } }),
      prisma.transitLeg.findMany({ where: { tripId }, orderBy: { targetDate: "asc" } }),
    ]);

    const model = buildPacingModel({ stages, stops, days, flights, transitLegs });

    expect(model.summary.totalNights).toBe(100);
    expect(model.summary.totalStops).toBe(45);
    expect(model.dayRows).toHaveLength(102);
    expect(model.summary.stayDaysCount).toBeGreaterThan(20);
    expect(model.summary.transitDaysCount).toBeGreaterThan(20);

    for (const d of model.dayRows) {
      expect(Number.isNaN(d.travelHours)).toBe(false);
      expect(d.travelHours).toBeGreaterThanOrEqual(0);
      expect(d.travelHours).toBeLessThanOrEqual(24);
    }

    // Verify specific grounded travel days
    const bkkToKbvDay = model.dayRows.find((d) => d.date === "2027-07-29");
    expect(bkkToKbvDay?.travelHours).toBe(2.9);

    const bromoToIjenDay = model.dayRows.find((d) => d.date === "2027-08-06");
    expect(bromoToIjenDay?.travelHours).toBe(4.6);

    const srt85Day = model.dayRows.find((d) => d.date === "2027-07-10");
    expect(srt85Day?.isOvernight).toBe(true);
    expect(srt85Day?.travelHours).toBe(9.5);
  });
});
