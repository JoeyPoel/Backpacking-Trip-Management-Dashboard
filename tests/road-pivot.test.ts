import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  convertFromEur,
  convertToEur,
  countryDefaultCurrency,
  formatLocalCurrency,
} from "@/lib/fx";
import { createLocalDbClient, resetLocalDbCache } from "@/lib/local-db";
import {
  computeStopPivot,
  findNextLockedFlightCollision,
  type PivotStopInput,
} from "@/lib/road-pivot";

const SAMPLE_STOPS: PivotStopInput[] = [
  { id: "s1", orderIndex: 1, title: "01. Koh Tao", startDate: "2027-07-14", endDate: "2027-07-18", nights: 4 },
  { id: "s2", orderIndex: 2, title: "02. Koh Phangan", startDate: "2027-07-18", endDate: "2027-07-19", nights: 1 },
  { id: "s3", orderIndex: 3, title: "03. Krabi", startDate: "2027-07-19", endDate: "2027-07-22", nights: 3 },
  { id: "s4", orderIndex: 4, title: "04. Singapore", startDate: "2027-07-22", endDate: "2027-07-25", nights: 3 },
];

describe("Road pivot engine & VND/LAK FX helpers", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    resetLocalDbCache();
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("extends and cascades all downstream stops forward with reverse dayShifts", () => {
    const res = computeStopPivot(SAMPLE_STOPS, "s1", "EXTEND_CASCADE", 1);
    expect(res.affectedCount).toBe(4);
    expect(res.stopUpdates[0]).toMatchObject({ id: "s1", startDate: "2027-07-14", endDate: "2027-07-19", nights: 5 });
    expect(res.stopUpdates[1]).toMatchObject({ id: "s2", startDate: "2027-07-19", endDate: "2027-07-20", nights: 1 });
    expect(res.stopUpdates[3]).toMatchObject({ id: "s4", startDate: "2027-07-23", endDate: "2027-07-26", nights: 3 });
    expect(res.dayShifts[0]).toEqual({ fromDate: "2027-07-24", toDate: "2027-07-25" });
  });

  it("absorbs +1n from the next stop with >=2 nights while keeping downstream flights locked", () => {
    const res = computeStopPivot(SAMPLE_STOPS, "s1", "EXTEND_ABSORB", 1);
    // Donor should skip s2 (1n) and borrow from s3 (3n), leaving s4 untouched!
    expect(res.stopUpdates.map((u) => u.id)).toEqual(["s1", "s2", "s3"]);
    expect(res.stopUpdates[0]).toMatchObject({ id: "s1", endDate: "2027-07-19", nights: 5 });
    expect(res.stopUpdates[1]).toMatchObject({ id: "s2", startDate: "2027-07-19", endDate: "2027-07-20", nights: 1 });
    expect(res.stopUpdates[2]).toMatchObject({ id: "s3", startDate: "2027-07-20", endDate: "2027-07-22", nights: 2 });
  });

  it("shortens and skips stops cleanly", () => {
    const shortRes = computeStopPivot(SAMPLE_STOPS, "s1", "SHORTEN", 1);
    expect(shortRes.stopUpdates[0]).toMatchObject({ id: "s1", endDate: "2027-07-17", nights: 3 });
    expect(shortRes.stopUpdates[3]).toMatchObject({ id: "s4", startDate: "2027-07-21", endDate: "2027-07-24", nights: 3 });

    const skipRes = computeStopPivot(SAMPLE_STOPS, "s2", "SKIP", 1);
    expect(skipRes.stopUpdates[0]).toMatchObject({ id: "s2", nights: 0, bookingStatus: "SKIPPED" });
    expect(skipRes.stopUpdates[1]).toMatchObject({ id: "s3", startDate: "2027-07-18", endDate: "2027-07-21", nights: 3 });
  });

  it("detects upcoming core/intercontinental flight collisions on cascade", () => {
    const hit = findNextLockedFlightCollision(
      [
        {
          id: "f-bypass",
          title: "Bypass",
          scope: "BYPASS_OPTION",
          targetDate: "2027-07-19",
          originIata: "KBV",
          destinationIata: "SIN",
        },
        {
          id: "f-core",
          title: "Flight #2 KBV -> SIN",
          scope: "REGIONAL_CORE",
          targetDate: "2027-07-22",
          originIata: "KBV",
          destinationIata: "SIN",
        },
      ],
      "2027-07-18",
      1,
    );
    expect(hit?.id).toBe("f-core");
  });

  it("persists stop pivot transactions cleanly in local-db across cache resets", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "road-pivot-db-"));
    tempDirs.push(dir);
    const storePath = path.join(dir, "trip-store.json");
    const db1 = createLocalDbClient(storePath);

    const trip = await db1.trip.create({
      data: { slug: "pivot-test", title: "Pivot Test", subtitle: "Test", regionLabel: "SEA" },
    });
    const stage = await db1.countryStage.create({
      data: {
        tripId: trip.id,
        slug: "stage-th",
        countryCode: "TH",
        name: "Thailand",
        orderIndex: 1,
        entryDate: "2027-07-14",
        exitDate: "2027-07-22",
        nights: 8,
        inclusiveCalendarDays: 9,
        inclusiveCalendarDays73: 9,
        visaType: "30d",
        visaLimitDays: 30,
        visaLimitDays73: 30,
        arrivalCardName: "TDAC",
        arrivalCardUrl: "https://tdac.immigration.go.th/",
        arrivalCardWindow: "72h",
        dailyLivingRateEur: 35,
        atmRules: "Visa 250 THB",
        criticalCaveats: "None",
      },
    });
    const stopA = await db1.itineraryStop.create({
      data: {
        tripId: trip.id,
        stageId: stage.id,
        slug: "stop-a",
        orderIndex: 1,
        title: "Stop A",
        location: "A",
        category: "ISLAND_BEACH",
        startDate: "2027-07-14",
        endDate: "2027-07-18",
        nights: 4,
        nights73: 4,
        timezone: "Asia/Bangkok",
        recommendedHostelsJson: "[]",
        priceRangeNote: "€15",
        operationalWarningsJson: "[]",
      },
    });
    const stopB = await db1.itineraryStop.create({
      data: {
        tripId: trip.id,
        stageId: stage.id,
        slug: "stop-b",
        orderIndex: 2,
        title: "Stop B",
        location: "B",
        category: "ISLAND_BEACH",
        startDate: "2027-07-18",
        endDate: "2027-07-22",
        nights: 4,
        nights73: 4,
        timezone: "Asia/Bangkok",
        recommendedHostelsJson: "[]",
        priceRangeNote: "€15",
        operationalWarningsJson: "[]",
      },
    });

    const pivot = computeStopPivot([stopA, stopB], stopA.id, "EXTEND_ABSORB", 1);
    await db1.$transaction(async (tx) => {
      for (const u of pivot.stopUpdates) {
        await tx.itineraryStop.update({
          where: { id: u.id },
          data: { startDate: u.startDate, endDate: u.endDate, nights: u.nights },
        });
      }
    });

    resetLocalDbCache();
    const db2 = createLocalDbClient(storePath);
    const updatedA = await db2.itineraryStop.findUnique({ where: { id: stopA.id } });
    const updatedB = await db2.itineraryStop.findUnique({ where: { id: stopB.id } });
    expect(updatedA?.nights).toBe(5);
    expect(updatedA?.endDate).toBe("2027-07-19");
    expect(updatedB?.nights).toBe(3);
    expect(updatedB?.startDate).toBe("2027-07-19");
  });

  it("supports VND and LAK conversions and country default currencies", () => {
    expect(countryDefaultCurrency("VN")).toBe("VND");
    expect(countryDefaultCurrency("LA")).toBe("LAK");
    expect(countryDefaultCurrency("TH")).toBe("THB");
    expect(countryDefaultCurrency("KH")).toBe("USD");
    expect(convertToEur(285000, "VND")).toBeCloseTo(10, 2);
    expect(convertToEur(235000, "LAK")).toBeCloseTo(10, 2);
    expect(convertFromEur(10, "VND")).toBeCloseTo(285000, 0);
    expect(formatLocalCurrency(500000, "VND")).toBe("500,000 VND");
    expect(formatLocalCurrency(100000, "LAK")).toBe("100,000 LAK");
  });
});
