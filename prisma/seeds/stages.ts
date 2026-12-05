import { VerificationStatus, type PrismaClient } from "@prisma/client";

/**
 * Seeds the 4 CountryStages (Thailand, Malaysia, Singapore, Indonesia) idempotently.
 * Returns a map from countryCode ("TH", "MY", "SG", "ID") to CountryStage id.
 */
export async function seedStages(
  prisma: PrismaClient,
  tripId: string,
): Promise<Record<string, string>> {
  const stagesData = [
    {
      slug: "stage-thailand",
      countryCode: "TH",
      name: "Thailand",
      orderIndex: 1,
      entryDate: "2027-07-06",
      exitDate: "2027-07-27",
      nights: 21,
      inclusiveCalendarDays: 22,
      inclusiveCalendarDays73: 22,
      visaType: "30-Day Visa-Free (reverted from 60d effective Sep 15, 2026) + Free TDAC",
      visaLimitDays: 30,
      visaLimitDays73: 30,
      arrivalCardName: "Thailand Digital Arrival Card (TDAC)",
      arrivalCardUrl: "https://tdac.immigration.go.th",
      arrivalCardWindow: "Submit Jul 3–6, 2027 (≤3 days prior)",
      dailyLivingRateEur: 28,
      atmRules:
        "Thai banks (Kasikorn/Krungsri/SCB/GSB) charge 250 THB Visa vs 350 THB Mastercard per withdrawal (AEON mall/Big C ATMs = 150 THB). Withdraw 20,000–30,000 THB on Visa; ALWAYS decline DCC.",
      criticalCaveats:
        "Dutch passport must expire after Mar 2028. Airlines/immigration can require verifiable onward exit within 30 days + 20,000 THB equivalent (carry onward ticket if departing overland by rail). Full Moon shifted to Tue Jul 20 due to dry holy days Asalha Bucha (Jul 18) & Khao Phansa (Jul 19).",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
      sourceDoc: "Both",
    },
    {
      slug: "stage-malaysia",
      countryCode: "MY",
      name: "Malaysia",
      orderIndex: 2,
      entryDate: "2027-07-27",
      exitDate: "2027-08-17",
      nights: 21,
      inclusiveCalendarDays: 22,
      inclusiveCalendarDays73: 22,
      visaType: "90-Day Visa-Free + Free MDAC (or MyNIISe app)",
      visaLimitDays: 90,
      visaLimitDays73: 90,
      arrivalCardName: "Malaysia Digital Arrival Card (MDAC)",
      arrivalCardUrl: "https://imigresen-online.imi.gov.my/mdac/main",
      arrivalCardWindow: "Submit Jul 24–27, 2027 (≤3 days prior)",
      dailyLivingRateEur: 25,
      atmRules:
        "Conflicting late-2026 reports: one guide cites flat RM 12 foreign fee while Wise says most banks charge RM 0—confirm on-screen before accepting. NO ATMs in Kuala Tahan (Taman Negara): withdraw RM 500+ at the 16:00 Jerantut ATM stop.",
      criticalCaveats:
        "MDAC cannot be edited after submission—double-check passport numbers. Southern Thailand border rail (Hat Yai→Padang Besar): NL Code Yellow vs UK FCDO warning (bypass via +€50 HKT→PEN or KBV→KUL if expanded). Canopy Walkway closed Fridays. Maulidur Rasul Sun Aug 15 + Mon Aug 16 replacement holiday.",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
      sourceDoc: "Both",
    },
    {
      slug: "stage-singapore",
      countryCode: "SG",
      name: "Singapore",
      orderIndex: 3,
      entryDate: "2027-08-17",
      exitDate: "2027-08-20",
      nights: 3,
      inclusiveCalendarDays: 4,
      inclusiveCalendarDays73: 4,
      visaType: "90-Day Visa-Free + Free SGAC (or MyICA app)",
      visaLimitDays: 90,
      visaLimitDays73: 90,
      arrivalCardName: "Singapore Arrival Card (SGAC)",
      arrivalCardUrl: "https://eservices.ica.gov.sg/sgarrivalcard/",
      arrivalCardWindow: "Submit Aug 14–17, 2027 (≤3 days prior, BEFORE Melaka coach)",
      dailyLivingRateEur: 56,
      atmRules: "Cashless-friendly; contactless cards and hawker cash work seamlessly.",
      criticalCaveats:
        "SGAC is mandatory at land checkpoints (Woodlands/Tuas) too—complete before boarding the Melaka coach. Timed 100% midweek after the Aug 9 National Day surge. Strict fines for eating/drinking on MRT or littering.",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
      sourceDoc: "Both",
    },
    {
      slug: "stage-indonesia",
      countryCode: "ID",
      name: "Indonesia",
      orderIndex: 4,
      entryDate: "2027-08-20",
      exitDate: "2027-09-21",
      nights: 32,
      inclusiveCalendarDays: 33,
      inclusiveCalendarDays73: 29,
      visaType: "C1 60-Day Single-Entry Tourist e-Visa (77n) / B1 30-Day e-VOA (73n)",
      visaLimitDays: 60,
      visaLimitDays73: 30,
      arrivalCardName: "All Indonesia Arrival Card + Bali Tourism Levy",
      arrivalCardUrl: "https://evisa.imigrasi.go.id",
      arrivalCardWindow:
        "C1 e-Visa: apply ~Jul 25–Aug 1 (5 working days; enter ≤90d). All Indonesia Card: Aug 17–20. Bali Levy (IDR 150,000): before entering Bali Aug 26.",
      dailyLivingRateEur: 26,
      atmRules:
        "Mandiri charges IDR 50,000 fee; BNI, Maybank, and Danamon reported fee-free at bank branches. Always use ATMs inside bank branches and wiggle the card slot. Puri Garden Ubud is CASH ONLY.",
      criticalCaveats:
        "C1 e-Visa requires 3-mo bank statement ≥$2,000 USD, photo, return flight; evisa.imigrasi.go.id shows both IDR 1.0M and IDR 1.5M (verify live checkout). Bali Levy IDR 150k applies even entering Bali domestically from Java (per ANWB). Overstay fine IDR 1,000,000/day. Grab/Gojek blocked on Uluwatu/Bukit Peninsula.",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
      sourceDoc: "Both",
    },
  ];

  const stageIds: Record<string, string> = {};
  for (const stage of stagesData) {
    const record = await prisma.countryStage.upsert({
      where: { slug: stage.slug },
      create: { ...stage, tripId },
      update: {
        tripId,
        name: stage.name,
        orderIndex: stage.orderIndex,
        entryDate: stage.entryDate,
        exitDate: stage.exitDate,
        nights: stage.nights,
        inclusiveCalendarDays: stage.inclusiveCalendarDays,
        inclusiveCalendarDays73: stage.inclusiveCalendarDays73,
        visaType: stage.visaType,
        visaLimitDays: stage.visaLimitDays,
        visaLimitDays73: stage.visaLimitDays73,
        arrivalCardName: stage.arrivalCardName,
        arrivalCardUrl: stage.arrivalCardUrl,
        arrivalCardWindow: stage.arrivalCardWindow,
        dailyLivingRateEur: stage.dailyLivingRateEur,
        atmRules: stage.atmRules,
        criticalCaveats: stage.criticalCaveats,
        verificationStatus: stage.verificationStatus,
        sourceDoc: stage.sourceDoc,
      },
    });
    stageIds[stage.countryCode] = record.id;
  }

  return stageIds;
}
