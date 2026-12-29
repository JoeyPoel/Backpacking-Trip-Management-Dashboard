import type { PrismaClient } from "@prisma/client";

/**
 * Seeds the authoritative SEA 2027 solo master plan (100 nights on the ground,
 * Mon Jul 5 – Thu Oct 14, 2027, Gulf + Andaman Coast, Overland Flores removed,
 * €7,700 Sweet Spot / €7,070 cash needed).
 */
export async function seedPlans(prisma: PrismaClient, tripId: string): Promise<void> {
  const fxRatesJson = JSON.stringify({
    EUR: 1,
    USD: 1.0801,
    GBP: 0.83413,
    THB: 36.783,
    MYR: 4.5235,
    SGD: 1.4002,
    IDR: 19880.54,
  });

  const plan = {
    tripId,
    slug: "master-100n",
    name: "100-Night Solo Master Plan",
    description:
      "Mon Jul 5 – Thu Oct 14, 2027 · 6 countries (TH, SG, ID, KH, VN, LA) · 43 bases · 6 flights · 40L one-bag.",
    outboundDate: "2027-07-05",
    arrivalGroundDate: "2027-07-06",
    returnDepartDate: "2027-10-14",
    returnLandNlDate: "2027-10-14",
    totalNights: 100,
    totalDaysDoorToDoor: 102,
    baseBudgetEur: 7700,
    reserveEur: 400,
    indonesiaVisaType: "30d e-VOA + 1 ext in Bali (60d) or 60d C1 Visit Visa",
    isActive: true,
    fxRatesJson,
    fxReferenceDate: "2026-12-04",
    sourceDoc: "SEA-2027-Bible",
    notes:
      "100 nights on the ground (Jul 6 – Oct 14, 2027). Swapped 6n Overland Flores (+€300) for 6n Andaman Coast while saving ~€100–€150 on Flight #2 (KBV→SIN). All-in Sweet Spot €7,700 (€7,070 cash still needed — €630 outbound flight already paid).",
  };

  await prisma.tripPlan.upsert({
    where: { slug: plan.slug },
    create: plan,
    update: plan,
  });
}
