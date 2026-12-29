import { z } from "zod";

export const planSwitchSchema = z.object({
  slug: z.string().min(1),
});

export const stopUpdateSchema = z.object({
  bookingStatus: z.enum(["UNBOOKED", "TARGETED", "BOOKED", "COMPLETED", "SKIPPED"]).optional(),
  bookedHostelName: z.string().max(180).nullable().optional(),
  bookedAddress: z.string().max(260).nullable().optional(),
  bookedConfirmation: z.string().max(120).nullable().optional(),
  bookedPriceEur: z.number().nonnegative().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const shiftStopSchema = z.object({
  action: z.enum(["EXTEND_CASCADE", "EXTEND_ABSORB", "SHORTEN", "SKIP"]),
  days: z.number().int().min(1).max(7).default(1),
  reason: z.string().max(400).optional(),
});

export const createStopSchema = z.object({
  stageId: z.string().min(1),
  title: z.string().min(2).max(120),
  location: z.string().min(2).max(160),
  category: z.enum([
    "CITY_CULTURE",
    "ISLAND_BEACH",
    "MOUNTAIN_TREK",
    "JUNGLE_NATURE",
    "TRANSIT_HUB",
    "LIVEABOARD_SEA",
  ]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nights: z.number().int().min(0).max(60),
  timezone: z.string().min(3).max(60),
  priceRangeNote: z.string().max(160).default("Custom stop"),
  notes: z.string().max(2000).optional(),
});

export const createActivitySchema = z.object({
  dayId: z.string().min(1),
  timeSlot: z.string().max(60).optional(),
  title: z.string().min(2).max(200),
  category: z.enum(["SIGHT", "HIKE", "PARTY", "TRANSIT", "ADMIN", "RECOVERY", "DIVE"]),
  localCostAmount: z.number().nonnegative().optional(),
  localCurrency: z.string().max(10).optional(),
  eurCost: z.number().nonnegative().optional(),
  operationalWarning: z.string().max(400).optional(),
  bookingUrl: z.string().url().optional().or(z.literal("")),
  notes: z.string().max(1000).optional(),
});

export const updateActivitySchema = z.object({
  isCompleted: z.boolean().optional(),
  title: z.string().min(2).max(200).optional(),
  timeSlot: z.string().max(60).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateFlightSchema = z.object({
  bookingStatus: z
    .enum(["RESEARCHING", "ALERT_SET", "TARGET_LOCKED", "BOOKED", "COMPLETED", "SKIPPED"])
    .optional(),
  pnrCode: z.string().max(80).nullable().optional(),
  bookedPriceEur: z.number().nonnegative().nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const updateTransitSchema = z.object({
  bookingStatus: z.enum(["UNBOOKED", "TARGETED", "BOOKED", "COMPLETED", "SKIPPED"]).optional(),
  pnrCode: z.string().max(80).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const createTodoSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(2000).default(""),
  phase: z.enum([
    "PRE_TRIP_URGENT",
    "FLIGHT_LOCK",
    "REGIONAL_AND_BEDS",
    "RAIL_RELEASE",
    "HEALTH_AND_INSURANCE",
    "INDONESIA_QUOTAS",
    "ON_THE_ROAD_T72H",
    "VERIFICATION_AUDIT",
    "PACKING_AND_FINANCE",
  ]),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  windowLabel: z.string().max(80).default("Custom"),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).default("MEDIUM"),
  linkedUrl: z.string().url().nullable().optional().or(z.literal("")),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateTodoSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "SKIPPED"]).optional(),
  bookingRef: z.string().max(120).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  priority: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
});

export const createLinkSchema = z.object({
  title: z.string().min(2).max(200),
  url: z.string().url(),
  category: z.enum([
    "FLIGHTS",
    "TRAINS_BUSES",
    "FERRIES_BOATS",
    "VISAS_ARRIVAL_CARDS",
    "PARKS_TICKETS",
    "HOSTELS",
    "INSURANCE_HEALTH",
    "ADVISORIES_SAFETY",
    "MONEY_ESIM",
  ]),
  countryCode: z.string().max(4).nullable().optional(),
  isOfficialGov: z.boolean().default(false),
  scamWarning: z.string().max(300).nullable().optional(),
  whenToUse: z.string().max(240).default("Reference"),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateRiskSchema = z.object({
  status: z.enum(["OPEN", "MONITORING", "MITIGATED"]).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const createBudgetItemSchema = z.object({
  pillar: z.enum([
    "PRE_TRIP_FIXED",
    "INTRA_ASIA_TRANSPORT",
    "HEADLINE_ACTIVITIES",
    "DAILY_LIVING_ATM",
  ]),
  title: z.string().min(2).max(220),
  countryCode: z.string().max(4).nullable().optional(),
  localAmount: z.number().nonnegative(),
  localCurrency: z.enum(["EUR", "USD", "GBP", "THB", "MYR", "SGD", "IDR", "VND", "LAK"]),
  plannedEur: z.number().nonnegative().optional(),
  actualPaidEur: z.number().nonnegative().optional(),
  isPaid: z.boolean().default(true),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateBudgetItemSchema = z.object({
  actualPaidEur: z.number().nonnegative().nullable().optional(),
  actualLocalAmount: z.number().nonnegative().nullable().optional(),
  actualLocalCurrency: z
    .enum(["EUR", "USD", "GBP", "THB", "MYR", "SGD", "IDR", "VND", "LAK"])
    .nullable()
    .optional(),
  isPaid: z.boolean().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateScenarioToggleSchema = z.object({
  isEnabled: z.boolean().optional(),
  deltaEur: z.number().optional(),
});

export const createNoteSchema = z.object({
  title: z.string().min(2).max(160),
  content: z.string().min(1).max(5000),
  tags: z.array(z.string().max(30)).default([]),
  isPinned: z.boolean().default(false),
});

export const updateNoteSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  content: z.string().min(1).max(5000).optional(),
  isPinned: z.boolean().optional(),
});

const gearCategoryEnum = z.enum([
  "BAG_SYSTEM",
  "FOOTWEAR_CLOTHING",
  "HOSTEL_EXPEDITION",
  "ELECTRONICS",
  "HEALTH_TOILETRIES",
  "FINANCE_DOCS",
]);

const gearStatusEnum = z.enum(["TO_BUY", "ALREADY_OWNED", "ORDERED", "PACKED"]);
const gearTierEnum = z.enum(["BUDGET", "MID_RANGE", "CUSTOM"]);
const gearLinkStatusEnum = z.enum([
  "VERIFIED_PRODUCT_URL",
  "RETAILER_SEARCH_LINK",
  "USER_CUSTOM",
]);

export const createGearItemSchema = z.object({
  name: z.string().min(2).max(180),
  category: gearCategoryEnum,
  status: gearStatusEnum.default("TO_BUY"),
  selectedTier: gearTierEnum.default("BUDGET"),
  quantity: z.number().int().min(1).max(20).default(1),
  wornOnTransit: z.boolean().default(false),
  estimatedVolumeLiters: z.number().min(0).max(50),
  estimatedWeightGrams: z.number().int().min(0).max(20000),
  budgetPriceEur: z.number().nonnegative(),
  midRangePriceEur: z.number().nonnegative().optional(),
  actualPaidEur: z.number().nonnegative().nullable().optional(),
  includedInMainBudget: z.boolean().default(false),
  isEssential: z.boolean().default(true),
  retailerName: z.string().max(80).nullable().optional(),
  purchaseUrl: z.string().url().nullable().optional().or(z.literal("")),
  altPurchaseUrl: z.string().url().nullable().optional().or(z.literal("")),
  linkStatus: gearLinkStatusEnum.default("USER_CUSTOM"),
  imageUrl: z.string().max(500).nullable().optional().or(z.literal("")),
  whyNeededNote: z.string().min(2).max(600),
  tripTags: z.array(z.string().max(40)).default([]),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateGearItemSchema = z.object({
  name: z.string().min(2).max(180).optional(),
  category: gearCategoryEnum.optional(),
  status: gearStatusEnum.optional(),
  selectedTier: gearTierEnum.optional(),
  quantity: z.number().int().min(1).max(20).optional(),
  wornOnTransit: z.boolean().optional(),
  estimatedVolumeLiters: z.number().min(0).max(50).optional(),
  estimatedWeightGrams: z.number().int().min(0).max(20000).optional(),
  budgetPriceEur: z.number().nonnegative().optional(),
  midRangePriceEur: z.number().nonnegative().optional(),
  actualPaidEur: z.number().nonnegative().nullable().optional(),
  retailerName: z.string().max(80).nullable().optional(),
  purchaseUrl: z.string().url().nullable().optional().or(z.literal("")),
  altPurchaseUrl: z.string().url().nullable().optional().or(z.literal("")),
  linkStatus: gearLinkStatusEnum.optional(),
  imageUrl: z.string().max(500).nullable().optional().or(z.literal("")),
  notes: z.string().max(1000).nullable().optional(),
});

export const fetchGearMetadataSchema = z.object({
  url: z.string().url().max(600),
});

const mapLayerKeyEnum = z.enum([
  "MAIN_STOPS",
  "TRANSPORT_LINES",
  "DEPARTURE_HUBS",
  "TEMPLES_CULTURE",
  "CAVES_NATURE",
  "OFF_ROUTE_DETOURS",
  "EXTRA_SLEEPS",
  "EXTRA_FEARS",
  "EXTRA_OCEAN",
  "EXTRA_CULTURE",
]);

const mapPinStatusEnum = z.enum(["PLANNED", "WISHLIST", "VISITED", "SKIPPED"]);

const pinPriceTierEnum = z.enum([
  "NONE",
  "FREE_CHEAP",
  "MODERATE",
  "MID_HIGH",
  "PRICEY",
  "SPLURGE",
]);

export const createMapPinSchema = z.object({
  name: z.string().min(2).max(160),
  layer: mapLayerKeyEnum.default("OFF_ROUTE_DETOURS"),
  description: z.string().max(2000).default(""),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  countryCode: z.string().max(4).nullable().optional(),
  priceTier: pinPriceTierEnum.default("NONE"),
  priceLabel: z.string().max(80).nullable().optional(),
  estimatedEur: z.number().nonnegative().nullable().optional(),
  isOffRoute: z.boolean().default(false),
  isOptional: z.boolean().default(false),
  status: mapPinStatusEnum.default("WISHLIST"),
  notes: z.string().max(2000).nullable().optional(),
});

export const updateMapPinSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  layer: mapLayerKeyEnum.optional(),
  description: z.string().max(2000).optional(),
  status: mapPinStatusEnum.optional(),
  priceTier: pinPriceTierEnum.optional(),
  priceLabel: z.string().max(80).nullable().optional(),
  estimatedEur: z.number().nonnegative().nullable().optional(),
  isOffRoute: z.boolean().optional(),
  isOptional: z.boolean().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

const wishlistStatusEnum = z.enum(["AVAILABLE", "CLAIMED", "RECEIVED"]);

export const createWishlistItemSchema = z.object({
  title: z.string().min(2).max(200),
  priceLabel: z.string().min(1).max(80),
  minEur: z.number().nonnegative().default(0),
  maxEur: z.number().nonnegative().default(0),
  retailers: z.string().max(200).default(""),
  productUrl: z.string().url().nullable().optional().or(z.literal("")),
  specNote: z.string().max(500).nullable().optional(),
  status: wishlistStatusEnum.default("AVAILABLE"),
  claimedBy: z.string().max(100).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateWishlistItemSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  priceLabel: z.string().min(1).max(80).optional(),
  minEur: z.number().nonnegative().optional(),
  maxEur: z.number().nonnegative().optional(),
  retailers: z.string().max(200).optional(),
  productUrl: z.string().url().nullable().optional().or(z.literal("")),
  specNote: z.string().max(500).nullable().optional(),
  status: wishlistStatusEnum.optional(),
  claimedBy: z.string().max(100).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const createFlexDaySchema = z.object({
  title: z.string().min(2).max(180),
  countryCode: z.string().min(2).max(4),
  extraNights: z.number().int().min(1).max(30),
  estimatedEur: z.number().nonnegative(),
  windowNote: z.string().max(200).default("Flexible"),
  whyWorthIt: z.string().min(2).max(600),
  isSelected: z.boolean().default(false),
  mapPinSlug: z.string().max(160).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateFlexDaySchema = z.object({
  title: z.string().min(2).max(180).optional(),
  extraNights: z.number().int().min(1).max(30).optional(),
  estimatedEur: z.number().nonnegative().optional(),
  isSelected: z.boolean().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

const vaccinationCategoryEnum = z.enum(["VACCINE", "CONSULT_ADMIN", "PREVENTION"]);
const vaccinationPriorityEnum = z.enum(["CORE", "OPTIONAL", "RESTRICTED_INFO"]);
const vaccinationStatusEnum = z.enum([
  "NEEDED",
  "BOOKED",
  "DOSE_1_DONE",
  "COMPLETED",
  "SKIPPED",
  "NOT_ELIGIBLE",
]);

export const createVaccinationSchema = z.object({
  name: z.string().min(2).max(200),
  category: vaccinationCategoryEnum.default("VACCINE"),
  priority: vaccinationPriorityEnum.default("OPTIONAL"),
  status: vaccinationStatusEnum.default("NEEDED"),
  dosesRequired: z.number().int().min(0).max(10).default(1),
  dosesCompleted: z.number().int().min(0).max(10).default(0),
  estimatedEur: z.number().nonnegative().default(0),
  actualPaidEur: z.number().nonnegative().nullable().optional(),
  reimbursedEur: z.number().nonnegative().nullable().optional(),
  targetWindow: z.string().min(1).max(120).default("May – Early Jun 2027"),
  scheduledDate: z.string().max(40).nullable().optional(),
  completedDate: z.string().max(40).nullable().optional(),
  clinicName: z.string().max(160).nullable().optional(),
  appliesToCountries: z.string().max(80).default("TH,SG,ID,KH,VN,LA"),
  guidanceNote: z.string().min(2).max(1000),
  officialUrl: z.string().url().nullable().optional().or(z.literal("")),
  notes: z.string().max(1500).nullable().optional(),
});

export const updateVaccinationSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  category: vaccinationCategoryEnum.optional(),
  priority: vaccinationPriorityEnum.optional(),
  status: vaccinationStatusEnum.optional(),
  dosesRequired: z.number().int().min(0).max(10).optional(),
  dosesCompleted: z.number().int().min(0).max(10).optional(),
  estimatedEur: z.number().nonnegative().optional(),
  actualPaidEur: z.number().nonnegative().nullable().optional(),
  reimbursedEur: z.number().nonnegative().nullable().optional(),
  targetWindow: z.string().min(1).max(120).optional(),
  scheduledDate: z.string().max(40).nullable().optional(),
  completedDate: z.string().max(40).nullable().optional(),
  clinicName: z.string().max(160).nullable().optional(),
  appliesToCountries: z.string().max(80).optional(),
  guidanceNote: z.string().min(2).max(1000).optional(),
  officialUrl: z.string().url().nullable().optional().or(z.literal("")),
  notes: z.string().max(1500).nullable().optional(),
});
