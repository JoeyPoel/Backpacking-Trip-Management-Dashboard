import { describe, expect, it } from "vitest";
import {
  computeGearTelemetry,
  deriveRetailerName,
  isBlockedIpOrHost,
  type GearItemLike,
} from "@/lib/gear";
import { FLAGSHIP_GEAR_ITEMS } from "../prisma/seeds/gear";

function toLike(overrides: Partial<GearItemLike>): GearItemLike {
  return {
    status: "TO_BUY",
    selectedTier: "BUDGET",
    quantity: 1,
    wornOnTransit: false,
    estimatedVolumeLiters: 1,
    estimatedWeightGrams: 500,
    budgetPriceEur: 20,
    midRangePriceEur: 40,
    actualPaidEur: null,
    includedInMainBudget: false,
    ...overrides,
  };
}

describe("One-Bag Gear Telemetry & SSRF Protections", () => {
  it("computes flagship 29-item seed within 24–35 L and 6.0–8.2 kg while excluding wornOnTransit & Airalo eSIM", () => {
    const likes: GearItemLike[] = FLAGSHIP_GEAR_ITEMS.map((item) => ({
      status: item.status ?? "TO_BUY",
      selectedTier: "BUDGET",
      quantity: item.quantity ?? 1,
      wornOnTransit: item.wornOnTransit ?? false,
      estimatedVolumeLiters: item.estimatedVolumeLiters,
      estimatedWeightGrams: item.estimatedWeightGrams,
      budgetPriceEur: item.budgetPriceEur,
      midRangePriceEur: item.midRangePriceEur,
      actualPaidEur: null,
      includedInMainBudget: item.includedInMainBudget ?? false,
    }));

    const tel = computeGearTelemetry(likes, { pricingTier: "BUDGET" });
    expect(tel.inBagVolumeLiters).toBeGreaterThanOrEqual(24);
    expect(tel.inBagVolumeLiters).toBeLessThanOrEqual(35);
    expect(tel.inBagWeightGrams).toBeGreaterThanOrEqual(6000);
    expect(tel.inBagWeightGrams).toBeLessThanOrEqual(8200);
    expect(tel.wornWeightGrams).toBe(1000); // 700 g shoes + 300 g pants
    expect(tel.wornVolumeLiters).toBe(8.0); // 6.5 L shoes + 1.5 L pants

    const manualBudgetSumExcludingAiralo = FLAGSHIP_GEAR_ITEMS.filter(
      (i) => !i.includedInMainBudget,
    ).reduce((acc, i) => acc + i.budgetPriceEur * (i.quantity ?? 1), 0);

    expect(tel.stillToBuyEur).toBeCloseTo(manualBudgetSumExcludingAiralo, 2);
  });

  it("adds exactly +1.65 kg and +2.5 L when includeLaptop toggle is enabled", () => {
    const baseItems: GearItemLike[] = [
      toLike({ estimatedVolumeLiters: 30, estimatedWeightGrams: 7500 }),
    ];

    const withoutLaptop = computeGearTelemetry(baseItems, { includeLaptop: false });
    const withLaptop = computeGearTelemetry(baseItems, { includeLaptop: true });

    expect(withLaptop.inBagVolumeLiters - withoutLaptop.inBagVolumeLiters).toBeCloseTo(2.5, 2);
    expect(withLaptop.inBagWeightGrams - withoutLaptop.inBagWeightGrams).toBe(1650);
    expect(withLaptop.inBagWeightKg).toBeCloseTo(9.15, 2);
  });

  it("never double-counts includedInMainBudget items across spend totals", () => {
    const items: GearItemLike[] = [
      toLike({
        status: "TO_BUY",
        budgetPriceEur: 63.88,
        midRangePriceEur: 63.88,
        actualPaidEur: 63.88,
        includedInMainBudget: true,
      }),
      toLike({
        status: "ALREADY_OWNED",
        budgetPriceEur: 63.88,
        includedInMainBudget: true,
      }),
      toLike({
        status: "TO_BUY",
        budgetPriceEur: 25,
        midRangePriceEur: 45,
        includedInMainBudget: false,
      }),
    ];

    const tel = computeGearTelemetry(items, { pricingTier: "BUDGET" });
    expect(tel.stillToBuyEur).toBe(25);
    expect(tel.alreadyOwnedSavingsEur).toBe(0);
    expect(tel.actualPaidEur).toBe(0);
    expect(tel.projectedGearSpendEur).toBe(25);
  });

  it("flags volume warnings (>36L), over-capacity (>40L), and airline weight limits (7.0 / 9.5 / 10.0 kg)", () => {
    const warnBag = computeGearTelemetry([
      toLike({ estimatedVolumeLiters: 37, estimatedWeightGrams: 7200 }),
    ]);
    expect(warnBag.volumeState).toBe("WARN");
    expect(warnBag.exceedsAirAsiaCabin).toBe(true);
    expect(warnBag.exceedsTargetRange).toBe(false);
    expect(warnBag.exceedsScootLimit).toBe(false);

    const overBag = computeGearTelemetry([
      toLike({ estimatedVolumeLiters: 41, estimatedWeightGrams: 10200 }),
    ]);
    expect(overBag.volumeState).toBe("OVER");
    expect(overBag.exceedsAirAsiaCabin).toBe(true);
    expect(overBag.exceedsTargetRange).toBe(true);
    expect(overBag.exceedsScootLimit).toBe(true);
  });

  it("blocks private/loopback/metadata IPs & hosts while allowing public retail domains", () => {
    for (const blocked of [
      "localhost",
      "127.0.0.1",
      "10.0.0.1",
      "169.254.169.254",
      "192.168.1.1",
      "172.16.0.5",
      "::1",
      "::ffff:127.0.0.1",
      "fe80::1",
      "service.internal",
    ]) {
      expect(isBlockedIpOrHost(blocked)).toBe(true);
    }

    expect(isBlockedIpOrHost("decathlon.nl")).toBe(false);
    expect(isBlockedIpOrHost("www.bever.nl")).toBe(false);
    expect(deriveRetailerName("www.decathlon.nl")).toBe("Decathlon NL");
    expect(deriveRetailerName("www.bever.nl")).toBe("Bever");
  });
});
