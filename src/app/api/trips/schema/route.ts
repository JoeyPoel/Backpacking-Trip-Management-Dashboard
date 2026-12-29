import { NextResponse } from "next/server";
import { SAMPLE_JAPAN_DEMO_TRIP } from "@/lib/ai-prompts";

/**
 * Returns a machine- and AI-readable contract describing `POST /api/trips/import`
 * and `PATCH /api/trips/[id]/adjust`, plus a working sample payload.
 */
export async function GET(): Promise<NextResponse> {
  try {
    return NextResponse.json({
      endpoints: {
        listTrips: "GET /api/trips",
        importTrip: "POST /api/trips/import",
        exportTrip: "GET /api/trips/[id]/export",
        adjustTrip: "PATCH /api/trips/[id]/adjust",
        activateTrip: "PATCH /api/trips/[id]/activate",
        deleteTrip: "DELETE /api/trips/[id]",
      },
      enums: {
        verificationStatus: [
          "VERIFIED_IN_DOC",
          "NEEDS_LIVE_CHECK",
          "CONDITIONAL_WEATHER_HAZARD",
          "ESTIMATE_IN_DOC",
        ],
        stopCategory: [
          "CITY_CULTURE",
          "ISLAND_BEACH",
          "MOUNTAIN_TREK",
          "JUNGLE_NATURE",
          "TRANSIT_HUB",
          "LIVEABOARD_SEA",
        ],
        activityCategory: ["SIGHT", "HIKE", "PARTY", "TRANSIT", "ADMIN", "RECOVERY", "DIVE"],
        bookingStatus: ["UNBOOKED", "TARGETED", "BOOKED", "COMPLETED", "SKIPPED"],
        flightScope: ["INTERCONTINENTAL_OPTION", "REGIONAL_CORE", "BYPASS_OPTION"],
        transitMode: [
          "TRAIN",
          "FERRY_CATAMARAN",
          "BUS_MINIVAN",
          "SHUTTLE",
          "LIVEABOARD",
          "RAIL_BORDER",
        ],
        taskPhase: [
          "PRE_TRIP_URGENT",
          "FLIGHT_LOCK",
          "REGIONAL_AND_BEDS",
          "RAIL_RELEASE",
          "HEALTH_AND_INSURANCE",
          "INDONESIA_QUOTAS",
          "ON_THE_ROAD_T72H",
          "VERIFICATION_AUDIT",
          "PACKING_AND_FINANCE",
        ],
        priority: ["CRITICAL", "HIGH", "MEDIUM", "LOW"],
        linkCategory: [
          "FLIGHTS",
          "TRAINS_BUSES",
          "FERRIES_BOATS",
          "VISAS_ARRIVAL_CARDS",
          "PARKS_TICKETS",
          "HOSTELS",
          "INSURANCE_HEALTH",
          "ADVISORIES_SAFETY",
          "MONEY_ESIM",
        ],
        riskCategory: [
          "VISA_BORDER",
          "SECURITY_ADVISORY",
          "VOLCANO_WILDFIRE",
          "WEATHER_SEASONAL",
          "HOLIDAY_CLOSURE",
          "INSURANCE_LEGAL",
          "MONEY_LOGISTICS",
          "HEALTH",
        ],
        severity: ["CRITICAL", "HIGH", "MEDIUM"],
        budgetPillar: [
          "PRE_TRIP_FIXED",
          "INTRA_ASIA_TRANSPORT",
          "HEADLINE_ACTIVITIES",
          "DAILY_LIVING_ATM",
        ],
        toggleKind: ["ADD_ON", "RESERVE", "CASHBACK"],
      },
      importPayloadShape: {
        activate: "boolean (default true)",
        mode: '"create" | "upsert" (default "upsert")',
        trip: {
          slug: "lowercase-kebab-slug (required, /^[a-z0-9-]+$/)",
          title: "string (2..140)",
          subtitle: "string (2..240)",
          regionLabel: "string (2..80)",
          coverImage: "string (default /images/destinations/komodo-rinjani.webp)",
          homeCurrency: "EUR (default)",
          outboundDate: "YYYY-MM-DD",
          arrivalGroundDate: "YYYY-MM-DD (optional)",
          returnDepartDate: "YYYY-MM-DD",
          returnLandNlDate: "YYYY-MM-DD (optional)",
          totalNights: "integer (1..365)",
          totalDaysDoorToDoor: "integer (1..365, optional)",
          baseBudgetEur: "number >= 0 (default 0)",
          reserveEur: "number >= 0 (default 0)",
          primaryVisaSummary: "string",
          fxRates: "Record<string, number> e.g. { EUR: 1, JPY: 162.5 }",
          fxReferenceDate: "YYYY-MM-DD (default 2026-12-04)",
          notes: "string | null (optional)",
        },
        stages:
          "[{ countryCode, name, entryDate, exitDate, nights, inclusiveCalendarDays?, visaType, visaLimitDays, arrivalCardName, arrivalCardUrl, arrivalCardWindow, dailyLivingRateEur, atmRules, criticalCaveats, verificationStatus }]",
        stops:
          "[{ slug, countryCode, title, location, category, startDate, endDate, nights, timezone, isBundledNight, imageUrl?, recommendedHostels, priceRangeNote, operationalWarnings, verificationStatus, notes? }]",
        days:
          "[{ dayNumber, date (YYYY-MM-DD), dayOfWeek?, stopSlug, countryCode, timezone, title, summary, holidayOrClosure?, isTransitDay, isBufferDay, activities: [{ timeSlot?, title, category, localCostAmount?, localCurrency?, eurCost?, operationalWarning?, holidayClosureTag?, bookingUrl?, imageUrl?, verificationStatus }] }]",
        flights:
          "[{ scope, title, originIata, destinationIata, airline, flightNumber?, targetDate, targetTimeWindow, timezone, benchmarkPriceNote, targetBudgetEur, baggageRule, baggageTrapWarning?, bookingWindow, transitRiskNote?, bookingUrl?, isRecommended, verificationStatus }]",
        transitLegs:
          "[{ countryCode, mode, title, operator, departureHub, arrivalHub, targetDate, scheduleText, timezone, localCostText, eurCost, bookingLeadTime, bookingUrl?, criticalWarning?, verificationStatus }]",
        todos:
          "[{ title, description, phase, dueDate?, windowLabel, priority, linkedUrl?, stopSlug?, verificationStatus }]",
        links: "[{ title, url, category, countryCode?, isOfficialGov, scamWarning?, whenToUse }]",
        risks:
          "[{ title, category, severity, countryCode?, affectedDates, affectedStops, verifiedRule, builtInMitigation, planBAction, planBDeltaEur, liveCheckUrl?, verificationStatus }]",
        budgetItems:
          "[{ pillar, title, countryCode?, localPriceText, localAmount?, localCurrency?, plannedEur, stopSlug?, verificationStatus }]",
        scenarioToggles: "[{ title, description, kind, deltaEur, isEnabled }]",
        notes: "[{ title, content, tags, isPinned }]",
      },
      adjustPayloadShape: {
        summaryNote: "string (optional, max 400)",
        updateTrip: "{ title?, subtitle?, outboundDate?, returnDepartDate?, baseBudgetEur?, reserveEur?, notes? }",
        addStages: "importStageSchema[]",
        addStops: "importStopSchema[]",
        updateStops:
          "[{ slug, title?, startDate?, endDate?, nights?, priceRangeNote?, operationalWarnings?, bookingStatus?, notes? }] (preserves bookedHostelName & bookedConfirmation)",
        removeStopSlugs: "string[]",
        upsertDays: "importDaySchema[]",
        addActivities: "[importActivitySchema & { date: YYYY-MM-DD }]",
        addFlights: "importFlightSchema[]",
        addTransitLegs: "importTransitSchema[]",
        addTodos: "importTodoSchema[]",
        addLinks: "importLinkSchema[]",
        addRisks: "importRiskSchema[]",
        addBudgetItems: "importBudgetItemSchema[] (preserves existing isPaid & actualPaidEur)",
        addNotes: "importNoteSchema[]",
      },
      sampleImportPayload: SAMPLE_JAPAN_DEMO_TRIP,
    });
  } catch (error: unknown) {
    console.error("GET /api/trips/schema error:", error);
    return NextResponse.json({ error: "Failed to build trip schema guide" }, { status: 500 });
  }
}
