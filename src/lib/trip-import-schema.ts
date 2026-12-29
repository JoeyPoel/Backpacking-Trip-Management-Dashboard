import { z } from "zod";

export const verificationStatusEnum = z.enum([
  "VERIFIED_IN_DOC",
  "NEEDS_LIVE_CHECK",
  "CONDITIONAL_WEATHER_HAZARD",
  "ESTIMATE_IN_DOC",
]);

export const stopCategoryEnum = z.enum([
  "CITY_CULTURE",
  "ISLAND_BEACH",
  "MOUNTAIN_TREK",
  "JUNGLE_NATURE",
  "TRANSIT_HUB",
  "LIVEABOARD_SEA",
]);

export const activityCategoryEnum = z.enum([
  "SIGHT",
  "HIKE",
  "PARTY",
  "TRANSIT",
  "ADMIN",
  "RECOVERY",
  "DIVE",
]);

export const bookingStatusEnum = z.enum([
  "UNBOOKED",
  "TARGETED",
  "BOOKED",
  "COMPLETED",
  "SKIPPED",
]);

export const flightScopeEnum = z.enum([
  "INTERCONTINENTAL_OPTION",
  "REGIONAL_CORE",
  "BYPASS_OPTION",
]);

export const transitModeEnum = z.enum([
  "TRAIN",
  "FERRY_CATAMARAN",
  "BUS_MINIVAN",
  "SHUTTLE",
  "LIVEABOARD",
  "RAIL_BORDER",
]);

export const taskPhaseEnum = z.enum([
  "PRE_TRIP_URGENT",
  "FLIGHT_LOCK",
  "REGIONAL_AND_BEDS",
  "RAIL_RELEASE",
  "HEALTH_AND_INSURANCE",
  "INDONESIA_QUOTAS",
  "ON_THE_ROAD_T72H",
  "VERIFICATION_AUDIT",
  "PACKING_AND_FINANCE",
]);

export const linkCategoryEnum = z.enum([
  "FLIGHTS",
  "TRAINS_BUSES",
  "FERRIES_BOATS",
  "VISAS_ARRIVAL_CARDS",
  "PARKS_TICKETS",
  "HOSTELS",
  "INSURANCE_HEALTH",
  "ADVISORIES_SAFETY",
  "MONEY_ESIM",
]);

export const riskCategoryEnum = z.enum([
  "VISA_BORDER",
  "SECURITY_ADVISORY",
  "VOLCANO_WILDFIRE",
  "WEATHER_SEASONAL",
  "HOLIDAY_CLOSURE",
  "INSURANCE_LEGAL",
  "MONEY_LOGISTICS",
  "HEALTH",
]);

export const budgetPillarEnum = z.enum([
  "PRE_TRIP_FIXED",
  "INTRA_ASIA_TRANSPORT",
  "HEADLINE_ACTIVITIES",
  "DAILY_LIVING_ATM",
]);

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const hostelRecommendationSchema = z.object({
  name: z.string().min(1),
  priceRange: z.string().default("Varies"),
  note: z.string().optional(),
  url: z.string().optional(),
});

export const importStageSchema = z.object({
  countryCode: z.string().min(2).max(4),
  name: z.string().min(2).max(100),
  entryDate: z.string().regex(isoDateRegex),
  exitDate: z.string().regex(isoDateRegex),
  nights: z.number().int().min(0).max(365),
  inclusiveCalendarDays: z.number().int().min(1).max(365).optional(),
  visaType: z.string().min(2).max(200),
  visaLimitDays: z.number().int().min(1).max(365).default(90),
  arrivalCardName: z.string().default("None / Standard Entry"),
  arrivalCardUrl: z.string().default("https://travel.state.gov"),
  arrivalCardWindow: z.string().default("Check 72h prior"),
  dailyLivingRateEur: z.number().nonnegative().default(40),
  atmRules: z.string().default("Verify local ATM fees and decline DCC."),
  criticalCaveats: z.string().default("Confirm passport 6-month validity."),
  verificationStatus: verificationStatusEnum.default("VERIFIED_IN_DOC"),
});

export const importStopSchema = z.object({
  slug: z.string().min(2).max(100),
  countryCode: z.string().min(2).max(4),
  title: z.string().min(2).max(140),
  location: z.string().min(2).max(180),
  category: stopCategoryEnum.default("CITY_CULTURE"),
  startDate: z.string().regex(isoDateRegex),
  endDate: z.string().regex(isoDateRegex),
  nights: z.number().int().min(0).max(120),
  timezone: z.string().min(3).max(80).default("UTC"),
  isBundledNight: z.boolean().default(false),
  imageUrl: z.string().nullable().optional(),
  recommendedHostels: z.array(hostelRecommendationSchema).default([]),
  priceRangeNote: z.string().default("TBD"),
  operationalWarnings: z.array(z.string()).default([]),
  verificationStatus: verificationStatusEnum.default("VERIFIED_IN_DOC"),
  notes: z.string().nullable().optional(),
});

export const importActivitySchema = z.object({
  timeSlot: z.string().max(80).nullable().optional(),
  title: z.string().min(2).max(240),
  category: activityCategoryEnum.default("SIGHT"),
  localCostAmount: z.number().nonnegative().nullable().optional(),
  localCurrency: z.string().max(10).nullable().optional(),
  eurCost: z.number().nonnegative().nullable().optional(),
  operationalWarning: z.string().max(500).nullable().optional(),
  holidayClosureTag: z.string().max(200).nullable().optional(),
  bookingUrl: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  verificationStatus: verificationStatusEnum.default("VERIFIED_IN_DOC"),
});

export const importDaySchema = z.object({
  dayNumber: z.number().int().min(1).max(365),
  date: z.string().regex(isoDateRegex),
  dayOfWeek: z.string().max(16).optional(),
  stopSlug: z.string().min(2).max(100),
  countryCode: z.string().min(2).max(4),
  timezone: z.string().min(3).max(80).default("UTC"),
  title: z.string().min(2).max(200),
  summary: z.string().default(""),
  holidayOrClosure: z.string().nullable().optional(),
  isTransitDay: z.boolean().default(false),
  isBufferDay: z.boolean().default(false),
  activities: z.array(importActivitySchema).default([]),
});

export const importFlightSchema = z.object({
  scope: flightScopeEnum.default("REGIONAL_CORE"),
  title: z.string().min(2).max(200),
  originIata: z.string().min(2).max(16),
  destinationIata: z.string().min(2).max(16),
  airline: z.string().default("TBD"),
  flightNumber: z.string().nullable().optional(),
  targetDate: z.string().regex(isoDateRegex),
  targetTimeWindow: z.string().default("TBD"),
  timezone: z.string().default("UTC"),
  benchmarkPriceNote: z.string().default("Estimate"),
  targetBudgetEur: z.number().nonnegative().default(0),
  baggageRule: z.string().default("Verify cabin & checked allowance"),
  baggageTrapWarning: z.string().nullable().optional(),
  bookingWindow: z.string().default("2–4 months prior"),
  transitRiskNote: z.string().nullable().optional(),
  bookingUrl: z.string().nullable().optional(),
  isRecommended: z.boolean().default(true),
  verificationStatus: verificationStatusEnum.default("NEEDS_LIVE_CHECK"),
});

export const importTransitSchema = z.object({
  countryCode: z.string().min(2).max(4),
  mode: transitModeEnum.default("TRAIN"),
  title: z.string().min(2).max(200),
  operator: z.string().default("Regional Operator"),
  departureHub: z.string().min(1).max(160),
  arrivalHub: z.string().min(1).max(160),
  targetDate: z.string().regex(isoDateRegex),
  scheduleText: z.string().default("Check timetable"),
  timezone: z.string().default("UTC"),
  localCostText: z.string().default("TBD"),
  eurCost: z.number().nonnegative().default(0),
  bookingLeadTime: z.string().default("Check operator"),
  bookingUrl: z.string().nullable().optional(),
  criticalWarning: z.string().nullable().optional(),
  verificationStatus: verificationStatusEnum.default("NEEDS_LIVE_CHECK"),
});

export const importTodoSchema = z.object({
  title: z.string().min(2).max(220),
  description: z.string().default(""),
  phase: taskPhaseEnum.default("PRE_TRIP_URGENT"),
  dueDate: z.string().regex(isoDateRegex).nullable().optional(),
  windowLabel: z.string().default("Pre-Trip"),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  linkedUrl: z.string().nullable().optional(),
  stopSlug: z.string().nullable().optional(),
  verificationStatus: verificationStatusEnum.default("VERIFIED_IN_DOC"),
});

export const importLinkSchema = z.object({
  title: z.string().min(2).max(200),
  url: z.string().url(),
  category: linkCategoryEnum.default("VISAS_ARRIVAL_CARDS"),
  countryCode: z.string().max(4).nullable().optional(),
  isOfficialGov: z.boolean().default(false),
  scamWarning: z.string().nullable().optional(),
  whenToUse: z.string().default("Reference"),
});

export const importRiskSchema = z.object({
  title: z.string().min(2).max(220),
  category: riskCategoryEnum.default("WEATHER_SEASONAL"),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM"]).default("MEDIUM"),
  countryCode: z.string().max(4).nullable().optional(),
  affectedDates: z.string().default("Entire trip"),
  affectedStops: z.string().default("General"),
  verifiedRule: z.string().min(2),
  builtInMitigation: z.string().min(2),
  planBAction: z.string().min(2),
  planBDeltaEur: z.number().default(0),
  liveCheckUrl: z.string().nullable().optional(),
  verificationStatus: verificationStatusEnum.default("NEEDS_LIVE_CHECK"),
});

export const importBudgetItemSchema = z.object({
  pillar: budgetPillarEnum,
  title: z.string().min(2).max(240),
  countryCode: z.string().max(4).nullable().optional(),
  localPriceText: z.string().default("EUR"),
  localAmount: z.number().nonnegative().nullable().optional(),
  localCurrency: z.string().max(10).nullable().optional(),
  plannedEur: z.number().nonnegative(),
  stopSlug: z.string().nullable().optional(),
  verificationStatus: verificationStatusEnum.default("ESTIMATE_IN_DOC"),
});

export const importToggleSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().default(""),
  kind: z.enum(["ADD_ON", "RESERVE", "CASHBACK"]).default("ADD_ON"),
  deltaEur: z.number(),
  isEnabled: z.boolean().default(false),
});

export const importNoteSchema = z.object({
  title: z.string().min(2).max(160),
  content: z.string().min(1),
  tags: z.array(z.string()).default([]),
  isPinned: z.boolean().default(true),
});

/**
 * Complete validated JSON contract for `POST /api/trips/import` allowing any AI or user
 * to save a complete, multi-country tour directly into the database.
 */
export const tripImportSchema = z.object({
  activate: z.boolean().default(true),
  mode: z.enum(["create", "upsert"]).default("upsert"),
  trip: z.object({
    slug: z
      .string()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
    title: z.string().min(2).max(140),
    subtitle: z.string().min(2).max(240),
    regionLabel: z.string().min(2).max(80),
    coverImage: z.string().default("/images/destinations/komodo-rinjani.webp"),
    homeCurrency: z.string().default("EUR"),
    outboundDate: z.string().regex(isoDateRegex),
    arrivalGroundDate: z.string().regex(isoDateRegex).optional(),
    returnDepartDate: z.string().regex(isoDateRegex),
    returnLandNlDate: z.string().regex(isoDateRegex).optional(),
    totalNights: z.number().int().min(1).max(365),
    totalDaysDoorToDoor: z.number().int().min(1).max(365).optional(),
    baseBudgetEur: z.number().nonnegative().default(0),
    reserveEur: z.number().nonnegative().default(0),
    primaryVisaSummary: z.string().default("Verify entry & arrival card requirements"),
    fxRates: z.record(z.string(), z.number().positive()).default({ EUR: 1 }),
    fxReferenceDate: z.string().default("2026-12-04"),
    notes: z.string().nullable().optional(),
  }),
  stages: z.array(importStageSchema).min(1),
  stops: z.array(importStopSchema).min(1),
  days: z.array(importDaySchema).min(1),
  flights: z.array(importFlightSchema).default([]),
  transitLegs: z.array(importTransitSchema).default([]),
  todos: z.array(importTodoSchema).default([]),
  links: z.array(importLinkSchema).default([]),
  risks: z.array(importRiskSchema).default([]),
  budgetItems: z.array(importBudgetItemSchema).default([]),
  scenarioToggles: z.array(importToggleSchema).default([]),
  notes: z.array(importNoteSchema).default([]),
});

export type TripImportInput = z.input<typeof tripImportSchema>;
export type TripImportPayload = z.infer<typeof tripImportSchema>;

/**
 * Non-destructive patch contract for `PATCH /api/trips/[id]/adjust` so AI can update
 * an existing saved tour while preserving booked hotels, PNR codes, and paid expenses.
 */
export const tripAdjustSchema = z.object({
  summaryNote: z.string().max(400).optional(),
  updateTrip: z
    .object({
      title: z.string().min(2).max(140).optional(),
      subtitle: z.string().min(2).max(240).optional(),
      outboundDate: z.string().regex(isoDateRegex).optional(),
      returnDepartDate: z.string().regex(isoDateRegex).optional(),
      baseBudgetEur: z.number().nonnegative().optional(),
      reserveEur: z.number().nonnegative().optional(),
      notes: z.string().nullable().optional(),
    })
    .optional(),
  addStages: z.array(importStageSchema).default([]),
  addStops: z.array(importStopSchema).default([]),
  updateStops: z
    .array(
      z.object({
        slug: z.string().min(1),
        title: z.string().optional(),
        startDate: z.string().regex(isoDateRegex).optional(),
        endDate: z.string().regex(isoDateRegex).optional(),
        nights: z.number().int().min(0).optional(),
        priceRangeNote: z.string().optional(),
        operationalWarnings: z.array(z.string()).optional(),
        bookingStatus: bookingStatusEnum.optional(),
        notes: z.string().nullable().optional(),
      }),
    )
    .default([]),
  removeStopSlugs: z.array(z.string()).default([]),
  upsertDays: z.array(importDaySchema).default([]),
  addActivities: z
    .array(
      importActivitySchema.extend({
        date: z.string().regex(isoDateRegex),
      }),
    )
    .default([]),
  addFlights: z.array(importFlightSchema).default([]),
  addTransitLegs: z.array(importTransitSchema).default([]),
  addTodos: z.array(importTodoSchema).default([]),
  addLinks: z.array(importLinkSchema).default([]),
  addRisks: z.array(importRiskSchema).default([]),
  addBudgetItems: z.array(importBudgetItemSchema).default([]),
  addNotes: z.array(importNoteSchema).default([]),
});

export type TripAdjustPayload = z.infer<typeof tripAdjustSchema>;
