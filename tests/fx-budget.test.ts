import { describe, expect, it } from "vitest";
import { calculateScenarioTotal, convertToEur } from "@/lib/fx";

describe("ECB Dec 4, 2026 FX conversion and scenario math", () => {
  it("converts THB, MYR, SGD, IDR, and USD accurately", () => {
    expect(convertToEur(36783, "THB")).toBeCloseTo(1000, 1);
    expect(convertToEur(19880.54, "IDR")).toBeCloseTo(1, 2);
    expect(convertToEur(69, "USD")).toBeCloseTo(63.88, 2);
    expect(convertToEur(48, "SGD")).toBeCloseTo(34.28, 2);
    expect(convertToEur(452.35, "MYR")).toBeCloseTo(100, 2);
  });

  it("computes scenario totals cleanly with enabled toggles", () => {
    const total = calculateScenarioTotal(4933.05, [
      { deltaEur: 37, isEnabled: true },
      { deltaEur: 50, isEnabled: false },
      { deltaEur: 400, isEnabled: true },
      { deltaEur: -150, isEnabled: true },
    ]);
    expect(total).toBe(5220.05);
  });
});
