import { describe, expect, it } from "vitest";
import {
  buildMasterTripPlannerPrompt,
  buildTripAdjustmentPrompt,
  SAMPLE_JAPAN_DEMO_TRIP,
} from "@/lib/ai-prompts";
import { getCountryTheme } from "@/lib/destination-media";
import { tripAdjustSchema, tripImportSchema } from "@/lib/trip-import-schema";

describe("AI Trip Import, Adjustment & Dynamic Country Themes", () => {
  it("validates SAMPLE_JAPAN_DEMO_TRIP against tripImportSchema", () => {
    const result = tripImportSchema.safeParse(SAMPLE_JAPAN_DEMO_TRIP);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.trip.slug).toBe("japan-autumn-demo");
      expect(result.data.stages.length).toBeGreaterThanOrEqual(1);
      expect(result.data.stops.length).toBeGreaterThanOrEqual(1);
      expect(result.data.days.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("rejects invalid slugs and malformed dates in tripImportSchema", () => {
    const badSlug = tripImportSchema.safeParse({
      ...SAMPLE_JAPAN_DEMO_TRIP,
      trip: {
        ...SAMPLE_JAPAN_DEMO_TRIP.trip,
        slug: "Invalid Slug With Spaces!",
      },
    });
    expect(badSlug.success).toBe(false);

    const badDate = tripImportSchema.safeParse({
      ...SAMPLE_JAPAN_DEMO_TRIP,
      trip: {
        ...SAMPLE_JAPAN_DEMO_TRIP.trip,
        outboundDate: "10/12/2027",
      },
    });
    expect(badDate.success).toBe(false);
  });

  it("validates realistic non-destructive patches against tripAdjustSchema", () => {
    const sampleDate = SAMPLE_JAPAN_DEMO_TRIP.days[0]?.date ?? "2027-10-12";
    const sampleStopSlug = SAMPLE_JAPAN_DEMO_TRIP.stops[0]?.slug ?? "tokyo";

    const result = tripAdjustSchema.safeParse({
      summaryNote: "Add Tsukiji market breakfast and update Shinkansen reminder",
      updateTrip: {
        subtitle: "Tokyo · Hakone · Kyoto · Osaka (Adjusted Pace)",
        baseBudgetEur: 2650,
      },
      updateStops: [
        {
          slug: sampleStopSlug,
          operationalWarnings: ["Book Shibuya Sky sunset slot 14 days prior"],
        },
      ],
      addActivities: [
        {
          date: sampleDate,
          timeSlot: "08:00",
          title: "Tsukiji Outer Market street food breakfast",
          category: "SIGHT",
          eurCost: 18,
          verificationStatus: "ESTIMATE_IN_DOC",
        },
      ],
      addTodos: [
        {
          title: "Reserve Hakone Romancecar seat",
          description: "Front observation car opens 1 month ahead",
          phase: "RAIL_RELEASE",
          priority: "MEDIUM",
          windowLabel: "T-30d",
        },
      ],
      addBudgetItems: [
        {
          pillar: "INTRA_ASIA_TRANSPORT",
          title: "Hakone Romancecar Supplement",
          countryCode: "JP",
          localPriceText: "¥1,200",
          localAmount: 1200,
          localCurrency: "JPY",
          plannedEur: 7.5,
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("generates complete Master Planner & Adjustment prompts with endpoint URLs", () => {
    const masterPrompt = buildMasterTripPlannerPrompt({
      destinations: "Peru (Lima -> Cusco -> Sacred Valley)",
      datesOrDuration: "14 nights in May 2027",
      budgetTarget: "€2,400 total",
      travelStyle: "Solo hiking & hostels",
      passportCountry: "Dutch (EUR)",
      apiBaseUrl: "http://localhost:3000",
    });

    expect(masterPrompt).toContain("Peru (Lima -> Cusco -> Sacred Valley)");
    expect(masterPrompt).toContain("http://localhost:3000/api/trips/import");
    expect(masterPrompt).toContain('"stages"');
    expect(masterPrompt).toContain('"budgetItems"');

    const adjustPrompt = buildTripAdjustmentPrompt({
      tripId: "trip_123",
      tripTitle: "Japan Autumn 2027",
      exportedJson: '{"trip":{"slug":"japan-autumn-2027"}}',
      userChangeRequest: "Add 1 extra night in Kyoto",
      apiBaseUrl: "http://localhost:3000",
    });

    expect(adjustPrompt).toContain("Japan Autumn 2027");
    expect(adjustPrompt).toContain("http://localhost:3000/api/trips/trip_123/adjust");
    expect(adjustPrompt).toContain("Add 1 extra night in Kyoto");
    expect(adjustPrompt).toContain("Preserve existing booked hostels, PNR confirmation codes");
  });

  it("assigns valid hex colors and custom country names for arbitrary non-SEA ISO codes", () => {
    for (const [code, label] of [
      ["JP", "Japan"],
      ["PE", "Peru"],
      ["MA", "Morocco"],
    ] as const) {
      const theme = getCountryTheme(code, label);
      expect(theme.code).toBe(code);
      expect(theme.name).toBe(label);
      expect(theme.barHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.dotHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(theme.borderHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});
