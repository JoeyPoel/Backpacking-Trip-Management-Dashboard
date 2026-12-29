import type { BudgetPillar, PrismaClient, ScenarioKind } from "@prisma/client";

/**
 * Seeds the exact 100-night Gulf + Andaman Sweet Spot €7,700.00 budget
 * (€630 already paid → €7,070 cash needed; saves ~€100–€150 switching Flight #2 to KBV→SIN)
 * plus modular toggles (+€400 reserve and optional extraordinary splurges incl. Andaman extras).
 */
export async function seedBudget(
  prisma: PrismaClient,
  tripId: string,
  _stopIds: Record<string, string>,
  flightIds: Record<string, string>,
): Promise<void> {
  const items: Array<{
    slug: string;
    orderIndex: number;
    pillar: BudgetPillar;
    title: string;
    countryCode?: string;
    localPriceText: string;
    localAmount: number;
    localCurrency: string;
    plannedEur: number;
    isPaid?: boolean;
    actualPaidEur?: number;
    flightSlug?: string;
  }> = [
    {
      slug: "bdg-outbound-bkk",
      orderIndex: 1,
      pillar: "PRE_TRIP_FIXED",
      title: "Outbound Flight (AMS/DUS → BKK) — PAID",
      localPriceText: "€630.00 (Paid)",
      localAmount: 630,
      localCurrency: "EUR",
      plannedEur: 630,
      isPaid: true,
      actualPaidEur: 630,
      flightSlug: "ic-flight-1-ams-bkk",
    },
    {
      slug: "bdg-return-bkk",
      orderIndex: 2,
      pillar: "PRE_TRIP_FIXED",
      title: "Return Flight (BKK → AMS/DUS, Oct 14)",
      localPriceText: "€600.00 (direct/flex; -€200–€250 if 1-stop)",
      localAmount: 600,
      localCurrency: "EUR",
      plannedEur: 600,
      flightSlug: "ic-flight-6-bkk-ams",
    },
    {
      slug: "bdg-visas-ins-esim",
      orderIndex: 3,
      pillar: "PRE_TRIP_FIXED",
      title: "Visas, 180d Insurance w/ Trekking & 90d Asia eSIM (+ top-up)",
      localPriceText: "Lean €340 / Sweet €410 / Up €510",
      localAmount: 410,
      localCurrency: "EUR",
      plannedEur: 410,
    },
    {
      slug: "bdg-ggd-vaccines",
      orderIndex: 4,
      pillar: "PRE_TRIP_FIXED",
      title: "Vaccinations (GGD Hollands Noorden: DTP, Hep A, Typhoid)",
      localPriceText: "Lean €50 (cashback) / Sweet €210 / Up €410 (+Rabies)",
      localAmount: 210,
      localCurrency: "EUR",
      plannedEur: 210,
    },
    {
      slug: "bdg-40l-gear",
      orderIndex: 5,
      pillar: "PRE_TRIP_FIXED",
      title: "40L Travel Gear (Bought in NL)",
      localPriceText: "Lean €450 / Sweet €750 / Up €1,250",
      localAmount: 750,
      localCurrency: "EUR",
      plannedEur: 750,
    },
    {
      slug: "bdg-4-intra-asia-flights",
      orderIndex: 6,
      pillar: "INTRA_ASIA_TRANSPORT",
      title: "4 Intra-Asia Flights (KBV→SIN, SIN→YIA, LBJ→SAI, HAN→LPQ)",
      localPriceText: "KBV→SIN saves ~€100–€150 vs Koh Samui USM",
      localAmount: 370,
      localCurrency: "EUR",
      plannedEur: 370,
    },
    {
      slug: "bdg-core-experiences",
      orderIndex: 7,
      pillar: "HEADLINE_ACTIVITIES",
      title: "Core Bucket-List Experiences (Khao Sok, Andaman Caves/Maya Bay, ENP, Java, Rinjani, Komodo, Angkor, Ha Giang, Phong Nha, Lan Ha, Slow Boat)",
      localPriceText: "100n Sweet Spot incl. Andaman caves & Maya Bay longtail",
      localAmount: 1430,
      localCurrency: "EUR",
      plannedEur: 1430,
    },
    {
      slug: "bdg-daily-living",
      orderIndex: 8,
      pillar: "DAILY_LIVING_ATM",
      title: "Everyday Living & Overland (~91n incl. 6n Andaman Coast: hostels, food, trains/buses/ferries, scooters, laundry, nights out)",
      localPriceText: "100n Sweet Spot (~€7,700–€7,750 all-in)",
      localAmount: 3300,
      localCurrency: "EUR",
      plannedEur: 3300,
    },
  ];

  for (const item of items) {
    await prisma.budgetItem.upsert({
      where: { slug: item.slug },
      create: {
        tripId,
        slug: item.slug,
        orderIndex: item.orderIndex,
        pillar: item.pillar,
        title: item.title,
        countryCode: item.countryCode ?? null,
        localPriceText: item.localPriceText,
        localAmount: item.localAmount,
        localCurrency: item.localCurrency,
        plannedEur: item.plannedEur,
        isPaid: item.isPaid ?? false,
        actualPaidEur: item.actualPaidEur ?? null,
        flightId: item.flightSlug ? (flightIds[item.flightSlug] ?? null) : null,
        verificationStatus: item.isPaid ? "VERIFIED_IN_DOC" : "ESTIMATE_IN_DOC",
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        orderIndex: item.orderIndex,
        pillar: item.pillar,
        title: item.title,
        localPriceText: item.localPriceText,
        localAmount: item.localAmount,
        localCurrency: item.localCurrency,
        plannedEur: item.plannedEur,
        flightId: item.flightSlug ? (flightIds[item.flightSlug] ?? null) : null,
      },
    });
  }

  const toggles: Array<{
    slug: string;
    orderIndex: number;
    title: string;
    description: string;
    kind: ScenarioKind;
    deltaEur: number;
    minDeltaEur?: number;
    maxDeltaEur?: number;
    isEnabled: boolean;
  }> = [
    { slug: "tgl-emergency-buffer", orderIndex: 1, title: "Untouched Emergency Buffer", description: "Optional cash reserve kept untouched unless needed.", kind: "RESERVE", deltaEur: 400, isEnabled: false },
    { slug: "tgl-hong-by-starlight", orderIndex: 2, title: "Hong by Starlight (Phang Nga Bay)", description: "Sea-cave kayaking & bioluminescent krathong paddle in Phang Nga Bay.", kind: "ADD_ON", deltaEur: 105, isEnabled: false },
    { slug: "tgl-deep-water-soloing", orderIndex: 3, title: "Deep Water Soloing (Tonsai / Railay)", description: "Half-day climb & ocean drop session with Basecamp Tonsai.", kind: "ADD_ON", deltaEur: 40, isEnabled: false },
    { slug: "tgl-ang-thong-camping", orderIndex: 4, title: "Ang Thong Deserted Island Camping", description: "Koh Wua Ta Lap overnight (3,600 THB tour + 300 THB park fee).", kind: "ADD_ON", deltaEur: 103, isEnabled: false },
    { slug: "tgl-pa-pae-retreat", orderIndex: 5, title: "Pa Pae Meditation Retreat (3-day)", description: "1,500 THB incl. room, 2 meals/day & white clothes (Hwy 1095).", kind: "ADD_ON", deltaEur: 40, isEnabled: false },
    { slug: "tgl-gibbon-experience", orderIndex: 6, title: "The Gibbon Experience (Laos)", description: "€228 (2D1N Giant Loop) to €355 (3D2N Classic) from Huay Xai pier.", kind: "ADD_ON", deltaEur: 228, minDeltaEur: 228, maxDeltaEur: 355, isEnabled: false },
    { slug: "tgl-hang-en-cave", orderIndex: 7, title: "Hang En 2D1N Cave Camping (Oxalis)", description: "9.5M VND (~€330) — verify Sep 14–16 dates (runs Dec to mid-Sep).", kind: "ADD_ON", deltaEur: 330, isEnabled: false },
    { slug: "tgl-bungee-jump", orderIndex: 8, title: "X-Centre 50m Jungle Bungee (Chiang Mai)", description: "2,200 THB jump only / 2,700 THB w/ photos & shirt (~€60–€80).", kind: "ADD_ON", deltaEur: 70, minDeltaEur: 60, maxDeltaEur: 80, isEnabled: false },
    { slug: "tgl-rabies-prep", orderIndex: 9, title: "2x Rabies Pre-Exposure Vaccines", description: "Optional add-on (+€192 at GGD Hollands Noorden).", kind: "ADD_ON", deltaEur: 192, isEnabled: false },
    { slug: "tgl-nl-vaccine-cashback", orderIndex: 10, title: "Dutch Aanvullende Vaccine Cashback", description: "Only if insurer offers ≤€12/mo w/ 100% coverage without base surcharge.", kind: "CASHBACK", deltaEur: -160, minDeltaEur: -160, maxDeltaEur: -100, isEnabled: false },
  ];

  for (const t of toggles) {
    await prisma.budgetScenarioToggle.upsert({
      where: { slug: t.slug },
      create: {
        tripId,
        slug: t.slug,
        orderIndex: t.orderIndex,
        title: t.title,
        description: t.description,
        kind: t.kind,
        deltaEur: t.deltaEur,
        minDeltaEur: t.minDeltaEur ?? null,
        maxDeltaEur: t.maxDeltaEur ?? null,
        isEnabled: t.isEnabled,
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        orderIndex: t.orderIndex,
        title: t.title,
        description: t.description,
        kind: t.kind,
        deltaEur: t.deltaEur,
        minDeltaEur: t.minDeltaEur ?? null,
        maxDeltaEur: t.maxDeltaEur ?? null,
      },
    });
  }
}
