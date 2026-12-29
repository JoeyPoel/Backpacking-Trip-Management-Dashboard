import type { PrismaClient } from "@prisma/client";

/**
 * Seeds the two authoritative SEA 2027 plans:
 * - `full-100n` (active default): 100 nights on the ground (incl. 6n Overland Flores), €7,800 base (€7,170 cash needed w/ €630 paid)
 * - `core-94n`: 94 nights on the ground (skip Overland Flores or reassign 6 flex days), €7,500 base (€6,870 cash needed w/ €630 paid)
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

  const plans = [
    {
      tripId,
      slug: "full-100n",
      name: "100-Night Full Loop (incl. Overland Flores)",
      description:
        "Mon Jul 5 – Thu Oct 14, 2027 · 6 countries (TH, SG, ID, KH, VN, LA) · 6 flights · includes 6n Overland Flores loop (+€300).",
      outboundDate: "2027-07-05",
      arrivalGroundDate: "2027-07-06",
      returnDepartDate: "2027-10-14",
      returnLandNlDate: "2027-10-14",
      totalNights: 100,
      totalDaysDoorToDoor: 102,
      baseBudgetEur: 7800,
      reserveEur: 400,
      indonesiaVisaType: "30d e-VOA + 1 ext in Bali (60d) or 60d C1 Visit Visa",
      isActive: true,
      fxRatesJson,
      fxReferenceDate: "2026-12-04",
      sourceDoc: "SEA-2027-Bible",
      notes: "100 nights on the ground (Jul 6 – Oct 14, 2027) including Optional 6n Overland Flores loop (+€300). €630 outbound flight already paid.",
    },
    {
      tripId,
      slug: "core-94n",
      name: "94-Night Core Plan (Skip Flores / +6 Flex Days)",
      description:
        "Mon Jul 5 – Thu Oct 14, 2027 · skips 6n Overland Flores loop (shifts KH/VN/LA/North TH 6 days earlier or parks 6 flex nights in VN/LA/TH).",
      outboundDate: "2027-07-05",
      arrivalGroundDate: "2027-07-06",
      returnDepartDate: "2027-10-14",
      returnLandNlDate: "2027-10-14",
      totalNights: 94,
      totalDaysDoorToDoor: 96,
      baseBudgetEur: 7500,
      reserveEur: 400,
      indonesiaVisaType: "30d e-VOA + 1 ext in Bali (60d) or 60d C1 Visit Visa",
      isActive: false,
      fxRatesJson,
      fxReferenceDate: "2026-12-04",
      sourceDoc: "SEA-2027-Bible",
      notes: "All-in Sweet Spot €7,500 (€6,870 cash still needed — €630 outbound flight already paid). Lean €6,160 / Upgraded €9,185.",
    },
  ];

  for (const plan of plans) {
    await prisma.tripPlan.upsert({
      where: { slug: plan.slug },
      create: plan,
      update: plan,
    });
  }
}
