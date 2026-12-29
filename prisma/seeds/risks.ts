import type { PrismaClient, RiskCategory, RiskSeverity } from "@prisma/client";

/**
 * Seeds all operational risks, closures, checkpoints & Plan Bs strictly from the trip bible.
 */
export async function seedRisks(
  prisma: PrismaClient,
  tripId: string,
  stageIds: Record<string, string>,
): Promise<void> {
  const risks: Array<{
    slug: string;
    title: string;
    category: RiskCategory;
    severity: RiskSeverity;
    countryCode?: string;
    stageSlug?: string;
    affectedDates: string;
    affectedStops: string;
    verifiedRule: string;
    builtInMitigation: string;
    planBAction: string;
    planBDeltaEur: number;
    liveCheckUrl?: string;
  }> = [
    {
      slug: "rsk-central-vn-typhoon",
      title: "Central Vietnam Storm / Typhoon Risk (Biggest Weather Risk)",
      category: "WEATHER_MONSOON" as RiskCategory,
      severity: "CRITICAL",
      countryCode: "VN",
      stageSlug: "stage-vn",
      affectedDates: "Sep 7–12, 2027",
      affectedStops: "Hoi An, Hue & Phong Nha",
      verifiedRule: "Early September brings elevated storm risk across Central Vietnam coast.",
      builtInMitigation: "Dedicated Weather Checkpoint built into Da Lat (Sep 5–7).",
      planBAction: "Skip sleeper bus to Hoi An and fly DLI → HAN straight to golden autumn North Vietnam.",
      planBDeltaEur: 70,
    },
    {
      slug: "rsk-indonesia-visa",
      title: "Indonesia Stay Exceeds 30-Day e-VOA (35n)",
      category: "VISA_BORDER",
      severity: "CRITICAL",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Jul 25 – Aug 29, 2027",
      affectedStops: "All Indonesia",
      verifiedRule: "Only visa bottleneck of the 6-country route (35n stay / 36 inclusive days).",
      builtInMitigation: "Use 30d e-VOA (IDR 500k) + 1 extension in Bali (+IDR 500k to 60d) OR 60d C1 Visit Visa.",
      planBAction: "Apply C1 Visit Visa before flying if you prefer zero Bali extension trip.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://evisa.imigrasi.go.id/",
    },
    {
      slug: "rsk-dutch-insurance-deadline",
      title: "Dec 31, 2026 Dutch Aanvullende Zorgverzekering Cutoff",
      category: "INSURANCE_LEGAL",
      severity: "CRITICAL",
      affectedDates: "By Dec 31, 2026",
      affectedStops: "Pre-Trip Netherlands",
      verifiedRule: "Only worth adding if ≤€12/mo w/ 100% vaccine coverage (Interpolis €8.82, VGZ €11.70, Zilveren Kruis €12.25) or if adding Rabies (~€192).",
      builtInMitigation: "Otherwise pay €210 GGD vaccines out-of-pocket.",
      planBAction: "Confirm exact insurer base-policy surcharge before switching.",
      planBDeltaEur: -160,
      liveCheckUrl: "https://www.ggdreisvaccinaties.nl/",
    },
    {
      slug: "rsk-keraton-monday",
      title: "Keraton & Taman Sari Closed Mondays",
      category: "HOLIDAY_CLOSURE",
      severity: "HIGH",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Mon Jul 26, 2027",
      affectedStops: "Yogyakarta",
      verifiedRule: "Keraton Sultan's Palace & Taman Sari Water Castle close on Mondays.",
      builtInMitigation: "Scheduled for Sun Jul 25 arrival afternoon; Mon Jul 26 does Jomblang Cave instead.",
      planBAction: "Swap to Sun afternoon if Flight #3 is delayed.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-ijen-clean-friday",
      title: "Kawah Ijen First-Friday Closure (Avoided)",
      category: "HOLIDAY_CLOSURE",
      severity: "MEDIUM",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Fri Aug 6, 2027",
      affectedStops: "Kawah Ijen",
      verifiedRule: "Kawah Ijen closes first Friday of each month.",
      builtInMitigation: "Trek is scheduled Sat Jul 31 morning — completely clear of Aug 6.",
      planBAction: "Check live sulfur/gas status 24h before 00:30 start.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-full-moon-holy-days",
      title: "Asalha Bucha / Khao Phansa Dry Holy Days & Sneaker Rule",
      category: "HOLIDAY_CLOSURE",
      severity: "HIGH",
      countryCode: "TH",
      stageSlug: "stage-th-south",
      affectedDates: "Jul 18–20, 2027",
      affectedStops: "Koh Phangan",
      verifiedRule: "Alcohol sales suspended on Sun Jul 18 & Mon Jul 19; Full Moon Party shifted to Tue Jul 20.",
      builtInMitigation: "Candlelit temple walks Jul 18, Bottle Beach Jul 19, party Tue Jul 20, recovery Wed Jul 21.",
      planBAction: "Wear closed-toe trail runners at Haad Rin (mandatory sneaker rule!).",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-bukit-grab-block",
      title: "Bukit Peninsula Grab/Gojek Pickup Ban",
      category: "MONEY_LOGISTICS",
      severity: "MEDIUM",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Aug 1–5, 2027",
      affectedStops: "Canggu & Uluwatu",
      verifiedRule: "Local transport unions block Grab/Gojek pickups around Bukit Peninsula beaches/temples.",
      builtInMitigation: "Use a shared driver for Padang Padang, Bingin & Uluwatu Temple/Kecak.",
      planBAction: "Negotiate round-trip fixed driver fare from hostel.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-thai-atm-fee",
      title: "Thai ATM Fee Gap (Visa 250 THB vs Mastercard 350 THB)",
      category: "MONEY_LOGISTICS",
      severity: "HIGH",
      countryCode: "TH",
      stageSlug: "stage-th-south",
      affectedDates: "Jul 6–22 & Sep 28–Oct 8",
      affectedStops: "All Thailand",
      verifiedRule: "Mastercard charges 350 THB per withdrawal vs Visa 250 THB (saves 100 THB each time).",
      builtInMitigation: "Withdraw 20,000 THB chunks on Trade Republic / Wise Visa debit; always decline DCC.",
      planBAction: "Keep Revolut Mastercard strictly as backup card.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-hang-en-season",
      title: "Hang En 2D1N Season Cutoff (Mid-September)",
      category: "WEATHER_SEASONAL",
      severity: "HIGH",
      countryCode: "VN",
      stageSlug: "stage-vn",
      affectedDates: "Sep 10–12, 2027",
      affectedStops: "Phong Nha-Ke Bang",
      verifiedRule: "Oxalis Hang En 2D1N (~€330) runs Dec to mid-Sep only.",
      builtInMitigation: "Check exact September 10–12 dates before committing.",
      planBAction: "Book Tu Lan 1-day (~€70, year-round) or Paradise + Dark Cave.",
      planBDeltaEur: -260,
    },
    {
      slug: "rsk-carryon-liquids",
      title: "Carry-On ≤100 ml Liquid Rule & Airline Weight Traps",
      category: "MONEY_LOGISTICS",
      severity: "HIGH",
      affectedDates: "All 6 flights",
      affectedStops: "Airports",
      verifiedRule: "Every liquid/gel/cream/paste/aerosol must be marked ≤100 ml inside one clear 1L ziplock; AirAsia = 7 kg cabin, Scoot = 10 kg free.",
      builtInMitigation: "Solid shampoo/deodorant bars + wear trail runners & long pants on transit days (6.8–7.8 kg in bag).",
      planBAction: "Pay checked-bag fee if laptop pushes pack over carrier limit.",
      planBDeltaEur: 37,
    },
    {
      slug: "rsk-pa-pae-no-atm",
      title: "Pa Pae Meditation Retreat — Cash / Wise Only (No ATM)",
      category: "MONEY_LOGISTICS",
      severity: "MEDIUM",
      countryCode: "TH",
      stageSlug: "stage-th-north",
      affectedDates: "Oct 2, 2027",
      affectedStops: "Pa Pae / Hwy 1095",
      verifiedRule: "No ATM in Pa Pae village; 1,500 THB (~€40) 3-day retreat payable in cash or Wise.",
      builtInMitigation: "Withdraw THB in Pai or Chiang Mai before arriving.",
      planBAction: "Visit Wat Pa Tam Wua (donation-based) if timing differs.",
      planBDeltaEur: 0,
    },
  ];

  for (const r of risks) {
    const safeCategory =
      (r.category as string) === "WEATHER_MONSOON" ? "WEATHER_SEASONAL" : r.category;
    await prisma.riskAndPlanB.upsert({
      where: { slug: r.slug },
      create: {
        tripId,
        slug: r.slug,
        title: r.title,
        category: safeCategory,
        severity: r.severity,
        countryCode: r.countryCode ?? null,
        stageId: r.stageSlug ? (stageIds[r.stageSlug] ?? null) : null,
        affectedDates: r.affectedDates,
        affectedStops: r.affectedStops,
        verifiedRule: r.verifiedRule,
        builtInMitigation: r.builtInMitigation,
        planBAction: r.planBAction,
        planBDeltaEur: r.planBDeltaEur,
        liveCheckUrl: r.liveCheckUrl ?? null,
        verificationStatus: "VERIFIED_IN_DOC",
        sourceDoc: "SEA-2027-Bible",
      },
      update: {
        title: r.title,
        category: safeCategory,
        severity: r.severity,
        countryCode: r.countryCode ?? null,
        stageId: r.stageSlug ? (stageIds[r.stageSlug] ?? null) : null,
        affectedDates: r.affectedDates,
        affectedStops: r.affectedStops,
        verifiedRule: r.verifiedRule,
        builtInMitigation: r.builtInMitigation,
        planBAction: r.planBAction,
        planBDeltaEur: r.planBDeltaEur,
        liveCheckUrl: r.liveCheckUrl ?? null,
      },
    });
  }
}
