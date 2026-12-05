import type { PrismaClient } from "@prisma/client";

const ECB_FX_RATES_2026_12_04 = JSON.stringify({
  EUR: 1,
  USD: 1.0801,
  GBP: 0.83413,
  THB: 36.783,
  MYR: 4.5235,
  SGD: 1.4002,
  IDR: 19880.54,
});

/**
 * Seeds the 77-Night Master Plan and 73-Night Zero-Extension Plan B idempotently.
 * Preserves active selection if plans already exist.
 */
export async function seedPlans(prisma: PrismaClient, tripId: string): Promise<void> {
  const existingPlans = await prisma.tripPlan.findMany({ where: { tripId } });
  const hasExistingActive = existingPlans.some((plan) => plan.isActive);

  const plans = [
    {
      slug: "master-77n",
      name: "77-Night Master Plan (C1 60-Day e-Visa)",
      description:
        "Mon Jul 5, 2027 (AMS/DUS) → Tue Sep 21, 2027 (DPS) → land NL Wed Sep 22. 77 nights on the ground / 80 days door-to-door across Thailand (21n), Malaysia (21n), Singapore (3n), and Indonesia (32n).",
      outboundDate: "2027-07-05",
      arrivalGroundDate: "2027-07-06",
      returnDepartDate: "2027-09-21",
      returnLandNlDate: "2027-09-22",
      totalNights: 77,
      totalDaysDoorToDoor: 80,
      baseBudgetEur: 4933.05,
      reserveEur: 400.0,
      indonesiaVisaType: "C1 60-Day Single-Entry Tourist e-Visa (IDR 1,000,000–1,500,000)",
      isActive: hasExistingActive
        ? existingPlans.find((p) => p.slug === "master-77n")?.isActive ?? true
        : true,
      fxRatesJson: ECB_FX_RATES_2026_12_04,
      fxReferenceDate: "2026-12-04",
      sourceDoc: "Both",
      notes:
        "Clears NL Regio Noord (Jul 10) and NRW (Jul 19) school breaks; captures KAYAK lowest-demand Sep + cheapest Tue DPS departure; avoids in-person biometric Indonesia extension.",
    },
    {
      slug: "alt-73n",
      name: "73-Night Zero-Extension Plan B (30-Day B1 e-VOA)",
      description:
        "Under-€5,000 alternative returning Fri Sep 17, 2027 (land NL Sat Sep 18). 73 nights / 76 days door-to-door; trims 4 Indonesian nights (1n Banyuwangi, 1n Canggu/Uluwatu, 1n Senggigi replacing 2n Kuta Lombok + Sat Sep 11 Wanua, 1n Labuan Bajo) for 29 inclusive calendar days inside 30d e-VOA (+1d margin).",
      outboundDate: "2027-07-05",
      arrivalGroundDate: "2027-07-06",
      returnDepartDate: "2027-09-17",
      returnLandNlDate: "2027-09-18",
      totalNights: 73,
      totalDaysDoorToDoor: 76,
      baseBudgetEur: 4781.26,
      reserveEur: 400.0,
      indonesiaVisaType: "B1 30-Day e-VOA (IDR 500,000; no extension needed, +1d margin)",
      isActive: hasExistingActive
        ? existingPlans.find((p) => p.slug === "alt-73n")?.isActive ?? false
        : false,
      fxRatesJson: ECB_FX_RATES_2026_12_04,
      fxReferenceDate: "2026-12-04",
      sourceDoc: "Both",
      notes:
        "Stages 1–3 identical (Jul 6 – Aug 20). Immigration counts both arrival and departure dates as full days; overstay fine is IDR 1,000,000/day.",
    },
  ];

  for (const plan of plans) {
    await prisma.tripPlan.upsert({
      where: { slug: plan.slug },
      create: { ...plan, tripId },
      update: {
        tripId,
        name: plan.name,
        description: plan.description,
        outboundDate: plan.outboundDate,
        arrivalGroundDate: plan.arrivalGroundDate,
        returnDepartDate: plan.returnDepartDate,
        returnLandNlDate: plan.returnLandNlDate,
        totalNights: plan.totalNights,
        totalDaysDoorToDoor: plan.totalDaysDoorToDoor,
        baseBudgetEur: plan.baseBudgetEur,
        reserveEur: plan.reserveEur,
        indonesiaVisaType: plan.indonesiaVisaType,
        fxRatesJson: plan.fxRatesJson,
        fxReferenceDate: plan.fxReferenceDate,
        sourceDoc: plan.sourceDoc,
        notes: plan.notes,
      },
    });
  }
}
