import type { PrismaClient } from "@prisma/client";

/**
 * Seeds the authoritative SEA 2027 Final Adjusted Solo Master Plan (100 nights on the ground,
 * Mon Jul 5 – Thu Oct 14, 2027, 6 countries, 8 stages, 45 stops, 6 flights,
 * 29-day Indonesia stay w/ zero e-VOA extension, €7,619 no-Rabies / €7,813 w/ Rabies).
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
    name: "100-Night Final Adjusted Solo Plan",
    description:
      "Mon Jul 5 – Thu Oct 14, 2027 · 6 countries · 45 stops · 6 flights · 29d ID e-VOA (zero ext.) · 40L one-bag.",
    outboundDate: "2027-07-05",
    arrivalGroundDate: "2027-07-06",
    returnDepartDate: "2027-10-14",
    returnLandNlDate: "2027-10-14",
    totalNights: 100,
    totalDaysDoorToDoor: 102,
    baseBudgetEur: 7619,
    reserveEur: 500,
    indonesiaVisaType: "30d e-VOA (29d — zero extension!)",
    isActive: true,
    fxRatesJson,
    fxReferenceDate: "2026-12-04",
    sourceDoc: "SEA-2027-Final-Adjusted",
    notes:
      "100 nights on the ground (Jul 6 – Oct 14, 2027). Indonesia trimmed to 28n / 29 calendar days (fits 30d e-VOA w/ zero extension). All-in: €7,619 no-Rabies (€6,989 cash needed) or €7,813 w/ Rabies (+€194, €7,183 cash needed) after €630 paid outbound flight; optional +€500 untouched emergency buffer.",
  };

  await prisma.tripPlan.upsert({
    where: { slug: plan.slug },
    create: plan,
    update: plan,
  });
}
