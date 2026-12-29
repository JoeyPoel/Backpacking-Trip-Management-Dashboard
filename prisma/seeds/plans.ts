import type { PrismaClient } from "@prisma/client";

/**
 * Seeds the authoritative SEA 2027 solo master plan (94 nights on the ground,
 * Mon Jul 5 – Fri Oct 8, 2027, Overland Flores removed, €7,500 Sweet Spot / €6,870 cash needed).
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
    slug: "core-94n",
    name: "94-Night Solo Master Plan",
    description:
      "Mon Jul 5 – Fri Oct 8, 2027 · 6 countries (TH, SG, ID, KH, VN, LA) · 38 bases · 6 flights · 40L one-bag.",
    outboundDate: "2027-07-05",
    arrivalGroundDate: "2027-07-06",
    returnDepartDate: "2027-10-08",
    returnLandNlDate: "2027-10-08",
    totalNights: 94,
    totalDaysDoorToDoor: 96,
    baseBudgetEur: 7500,
    reserveEur: 400,
    indonesiaVisaType: "30d e-VOA + 1 ext in Bali (60d) or 60d C1 Visit Visa",
    isActive: true,
    fxRatesJson,
    fxReferenceDate: "2026-12-04",
    sourceDoc: "SEA-2027-Bible",
    notes:
      "94 nights on the ground (Jul 6 – Oct 8, 2027). All-in Sweet Spot €7,500 (€6,870 cash still needed — €630 outbound flight already paid). Lean €6,160 / Upgraded €9,185.",
  };

  await prisma.tripPlan.upsert({
    where: { slug: plan.slug },
    create: plan,
    update: plan,
  });
}
