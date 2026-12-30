import type { BudgetPillar, PrismaClient, ScenarioKind } from "@prisma/client";

/**
 * Seeds the exact Final Adjusted 100-night budget:
 * Base (no Rabies) = €7,619.00 (€630 paid → €6,989 cash needed).
 * With Rabies toggle (+€194) = €7,813.00 (€7,183 cash needed).
 * Optional +€500 untouched emergency buffer → €7,489 / €7,683 cash target.
 * Sum check: 630 + 370 + 396 + 198 + 350 + 600 + 625 + 2110 + 2340 = 7,619 exact.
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
      title: "Flight #1: Outbound (AMS/DUS → BKK) — PAID",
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
      title: "Flight #6: Return (BKK → AMS/DUS, 1-stop Oct 14)",
      localPriceText: "€370.00 (1-stop Oct return)",
      localAmount: 370,
      localCurrency: "EUR",
      plannedEur: 370,
      flightSlug: "ic-flight-6-bkk-ams",
    },
    {
      slug: "bdg-visas-ins-esim",
      orderIndex: 3,
      pillar: "PRE_TRIP_FIXED",
      title: "Visas, Allianz 185d Ins., Airalo eSIM & IRB 1968",
      localPriceText: "Allianz €185 + ID €36 + KH €28 + LA €37 + eSIM €85 + IRB €25",
      localAmount: 396,
      localCurrency: "EUR",
      plannedEur: 396,
    },
    {
      slug: "bdg-ggd-vaccines",
      orderIndex: 4,
      pillar: "PRE_TRIP_FIXED",
      title: "Vaccinations (Reisprik Hoorn out-of-pocket — Standard)",
      localPriceText: "€198 standard (€392 w/ 2× Rabies toggle; no aanvullende switch)",
      localAmount: 198,
      localCurrency: "EUR",
      plannedEur: 198,
    },
    {
      slug: "bdg-40l-gear-banking",
      orderIndex: 5,
      pillar: "PRE_TRIP_FIXED",
      title: "40L Gear Kit & Hybrid Banking Fees",
      localPriceText: "~€302 gear + €48 (Cash / Revolut / Rabo Comfort 4m)",
      localAmount: 350,
      localCurrency: "EUR",
      plannedEur: 350,
    },
    {
      slug: "bdg-regional-flights",
      orderIndex: 6,
      pillar: "INTRA_ASIA_TRANSPORT",
      title: "Regional Flights (#2, #3, #4A/#4B Split, #5)",
      localPriceText: "KBV→SIN €65 + SIN→YIA €110 + LBJ→SIN→SAI €280 + HAN→LPQ €145",
      localAmount: 600,
      localCurrency: "EUR",
      plannedEur: 600,
    },
    {
      slug: "bdg-overland-transit",
      orderIndex: 7,
      pillar: "INTRA_ASIA_TRANSPORT",
      title: "Intercity Overland & Sea Transit (~35 Legs)",
      localPriceText: "Trains, buses, ferries & shuttles (zero Samui/Lanta/Kuta backtrack)",
      localAmount: 625,
      localCurrency: "EUR",
      plannedEur: 625,
    },
    {
      slug: "bdg-core-experiences",
      orderIndex: 8,
      pillar: "HEADLINE_ACTIVITIES",
      title: "Parks, Treks & Headline Tours (All Big Tickets Kept)",
      localPriceText: "Khao Sok €80, Yogya €145, Bromo/Ijen €100, Rinjani €245, Komodo €225, Angkor €150, VN €540, ENP €185",
      localAmount: 2110,
      localCurrency: "EUR",
      plannedEur: 2110,
    },
    {
      slug: "bdg-daily-living",
      orderIndex: 9,
      pillar: "DAILY_LIVING_ATM",
      title: "Everyday Living (~89 paid nights: street food, warungs, hawkers, hostels)",
      localPriceText: "Singapore 3n (+1n transit); 6 countries",
      localAmount: 2340,
      localCurrency: "EUR",
      plannedEur: 2340,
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
        sourceDoc: "SEA-2027-Final-Adjusted",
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
    { slug: "tgl-rabies-prep", orderIndex: 1, title: "2× Rabies PrEP (Reisprik Hoorn)", description: "Adds +€194 (spaced ≥7d apart) → €7,813 all-in / €7,183 cash needed.", kind: "ADD_ON", deltaEur: 194, isEnabled: false },
    { slug: "tgl-emergency-buffer", orderIndex: 2, title: "Untouched Emergency Buffer", description: "Recommended +€500 reserve (€7,489 no-Rabies / €7,683 w/ Rabies cash target).", kind: "RESERVE", deltaEur: 500, isEnabled: false },
    { slug: "tgl-ang-thong-camping", orderIndex: 3, title: "Ang Thong Deserted Island Camping", description: "Optional Koh Wua Ta Lap overnight off Koh Phangan.", kind: "ADD_ON", deltaEur: 103, isEnabled: false },
    { slug: "tgl-pa-pae-retreat", orderIndex: 4, title: "Pa Pae Flexible Meditation Retreat", description: "1–2n on Hwy 1095 (any arrival day; cash/Wise only, no ATMs).", kind: "ADD_ON", deltaEur: 40, isEnabled: false },
    { slug: "tgl-gibbon-experience", orderIndex: 5, title: "The Gibbon Experience (Laos)", description: "€228 (2D1N Giant Loop) to €355 (3D2N Classic) from Huay Xai.", kind: "ADD_ON", deltaEur: 228, minDeltaEur: 228, maxDeltaEur: 355, isEnabled: false },
    { slug: "tgl-hang-en-cave", orderIndex: 6, title: "Hang En 2D1N Cave Camping (Oxalis)", description: "Optional Phong Nha expedition (~€330).", kind: "ADD_ON", deltaEur: 330, isEnabled: false },
    { slug: "tgl-bungee-jump", orderIndex: 7, title: "X-Centre 50m Jungle Bungee (Chiang Mai)", description: "Optional jump in Chiang Mai (~€60–€80).", kind: "ADD_ON", deltaEur: 70, minDeltaEur: 60, maxDeltaEur: 80, isEnabled: false },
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
        sourceDoc: "SEA-2027-Final-Adjusted",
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
