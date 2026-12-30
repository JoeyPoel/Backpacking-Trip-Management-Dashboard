import type { PrismaClient, RiskCategory, RiskSeverity } from "@prisma/client";

/**
 * Seeds all operational risks, closures, checkpoints & Plan Bs from the Final Adjusted 100N Solo Plan.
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
      slug: "rsk-thai-closures",
      title: "Nam Talu, Blue Pool & Maya Bay Seasonal Closures",
      category: "HOLIDAY_CLOSURE",
      severity: "HIGH",
      countryCode: "TH",
      stageSlug: "stage-th-south",
      affectedDates: "Jul 11–28, 2027",
      affectedStops: "Khao Sok, Krabi Mainland & Phi Phi",
      verifiedRule: "Nam Talu Cave closed Jun 1–Nov 30 (flash-flood safety); Blue Pool closed May–Oct; Maya Bay closes Aug 1–Sep 30 (knee-deep wading only, swimming banned); Dragon's Crest gate closes strictly 14:00.",
      builtInMitigation: "Coral Cave only at Khao Sok; 07:30 start for Dragon's Crest; Maya Bay timed Jul 28 morning before Aug 1 closure.",
      planBAction: "Swap to Emerald Pool & Ao Luk sheltered mangroves if rain hits.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-sri-tanjung-1459",
      title: "UPDATED GAPEKA Departure: 14:59 KA Sri Tanjung (NOT 15:40!)",
      category: "MONEY_LOGISTICS",
      severity: "CRITICAL",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Fri Aug 6, 2027",
      affectedStops: "Mount Bromo → Banyuwangi",
      verifiedRule: "Updated GAPEKA timetable moves KA Sri Tanjung departure from Probolinggo up to 14:59 (arr. Banyuwangi Kota 19:35).",
      builtInMitigation: "Leave Cemoro Lawang by 11:30 sharp after 03:00 King Kong Hill sunrise.",
      planBAction: "Take private driver to Probolinggo Station or evening bus to Banyuwangi if delayed.",
      planBDeltaEur: 15,
    },
    {
      slug: "rsk-ijen-rinjani-medical",
      title: "Ijen Doctor Cert (≤3d) & Rinjani Medical / Prior-Hike Proof",
      category: "HEALTH",
      severity: "CRITICAL",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Aug 7 & Aug 20–23, 2027",
      affectedStops: "Kawah Ijen & Mount Rinjani",
      verifiedRule: "Ijen requires online e-ticket (IDR 150k), doctor health cert ≤3d old & dual-cartridge gas mask (crater descent gated daily by gas). Rinjani requires eRinjani permit, prior mountain-hiking proof, partner trekking insurance, shared group & ≤1d medical check.",
      builtInMitigation: "Sat Aug 7 trek clears Fri Aug 6 Clean Friday; Fri Aug 20 mandatory Rinjani base night completes medical check.",
      planBAction: "Enjoy crater-rim/viewpoint sunrise if sulfur gas gates Ijen crater descent.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-komodo-siora-quota",
      title: "Komodo SiOra 1,000/Day Quota & Night-Sailing Ban",
      category: "VISA_BORDER",
      severity: "HIGH",
      countryCode: "ID",
      stageSlug: "stage-id",
      affectedDates: "Aug 24–27, 2027",
      affectedStops: "Komodo National Park",
      verifiedRule: "Park enforces 1,000/day SiOra visitor quota and Jan 2026 night-sailing ban inside park waters.",
      builtInMitigation: "Book Wanua Adventure Tue Aug 24 sailing in May–Jun and confirm SiOra registration; 41h sea/volcanic-ash buffer in Labuan Bajo before Day 29 Flight #4A.",
      planBAction: "Reschedule day-boat out of Labuan Bajo if sea swells delay liveaboard.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://wanuaadventure.com/",
    },
    {
      slug: "rsk-sia-scoot-powerbank",
      title: "SIA / Scoot Jan 1, 2027 >100 Wh Power Bank Ban",
      category: "MONEY_LOGISTICS",
      severity: "HIGH",
      affectedDates: "All Scoot & SQ flights",
      affectedStops: "KBV→SIN, SIN→YIA, LBJ→SIN→SAI",
      verifiedRule: "From Jan 1, 2027 SIA & Scoot strictly enforce >100 Wh bans, crisp factory Wh label check, seat-pocket storage only (never overhead bin), and zero in-flight charging.",
      builtInMitigation: "Replace scratched Action Re-Load with BlueBuilt 20,000 mAh 45W (314 g) featuring crisp Wh printing.",
      planBAction: "Carry printed manufacturer spec sheet just in case.",
      planBDeltaEur: 35,
    },
    {
      slug: "rsk-central-vn-typhoon",
      title: "Central Vietnam Typhoon / Flood Risk",
      category: "WEATHER_SEASONAL",
      severity: "CRITICAL",
      countryCode: "VN",
      stageSlug: "stage-vn",
      affectedDates: "Sep 8–13, 2027",
      affectedStops: "Hoi An & Phong Nha",
      verifiedRule: "September brings elevated storm/flood risk across Central Vietnam; Phong Nha shifted 3 days earlier ahead of mid-Sep peaks.",
      builtInMitigation: "Dedicated Weather Checkpoint built into Da Lat (Sep 6–8).",
      planBAction: "Skip sleeper bus to Hoi An and fly DLI → HAN straight to North Vietnam.",
      planBDeltaEur: 70,
    },
    {
      slug: "rsk-muay-thai-insurance",
      title: "Muay Thai Sparring Excluded by Travel Insurers",
      category: "INSURANCE_LEGAL",
      severity: "HIGH",
      countryCode: "TH",
      stageSlug: "stage-th-north",
      affectedDates: "Oct 7–11, 2027",
      affectedStops: "Chiang Mai",
      verifiedRule: "Allianz Direct Comfort + Risicosporten covers >3,000 m trekking (Rinjani) but excludes Muay Thai sparring and unlicensed motorbike driving (no Cat. A + IRB 1968).",
      builtInMitigation: "Book Ha Giang as Easy Rider passenger; skip Muay Thai sparring in Chiang Mai (pad-work fitness or cooking class instead); skip DWS if July swell rough.",
      planBAction: "Stick to covered activities.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-ayutthaya-oct-flood",
      title: "October Chao Phraya Flood Alerts (Ayutthaya)",
      category: "WEATHER_SEASONAL",
      severity: "MEDIUM",
      countryCode: "TH",
      stageSlug: "stage-th-north",
      affectedDates: "Tue Oct 12, 2027",
      affectedStops: "Ayutthaya Stop",
      verifiedRule: "Peak October rains occasionally trigger Chao Phraya river flood alerts around Ayutthaya ruins.",
      builtInMitigation: "24/7 left-luggage room at Ayutthaya Station + easy 1h local train straight into Bangkok.",
      planBAction: "Stay on SRT #10 straight into Bangkok Krung Thep Aphiwat if flood alerts are active.",
      planBDeltaEur: 0,
    },
    {
      slug: "rsk-th-kh-border-closed",
      title: "TH–KH Land Border Closed · Use Bavet/Moc Bai into VN",
      category: "VISA_BORDER",
      severity: "HIGH",
      countryCode: "KH",
      stageSlug: "stage-kh",
      affectedDates: "Sep 4, 2027",
      affectedStops: "Phnom Penh → HCMC",
      verifiedRule: "Avoid closed TH–KH land borders; Bavet/Moc Bai crossing from Cambodia into Vietnam is open.",
      builtInMitigation: "Fly Flight #4B SQ164 directly into Siem Reap (SAI); exit Cambodia via Giant Ibis bus through Bavet/Moc Bai.",
      planBAction: "Verify live border status 48h prior.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://www.nederlandwereldwijd.nl/reisadvies",
    },
    {
      slug: "rsk-pa-pae-no-atm",
      title: "Pa Pae Meditation Retreat — No Village ATMs",
      category: "MONEY_LOGISTICS",
      severity: "MEDIUM",
      countryCode: "TH",
      stageSlug: "stage-th-north",
      affectedDates: "Oct 3–7, 2027",
      affectedStops: "Pa Pae / Hwy 1095",
      verifiedRule: "No ATMs exist in Pa Pae village; Flexible Retreat accepts ANY arrival day (unlike fixed-date Structured Retreats).",
      builtInMitigation: "Bring cash/Revolut/Wise ready before leaving Pai/Chiang Mai.",
      planBAction: "Keep cash reserve from Bangkok SuperRich swap.",
      planBDeltaEur: 0,
    },
  ];

  for (const r of risks) {
    await prisma.riskAndPlanB.upsert({
      where: { slug: r.slug },
      create: {
        tripId,
        slug: r.slug,
        title: r.title,
        category: r.category,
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
        sourceDoc: "SEA-2027-Final-Adjusted",
      },
      update: {
        title: r.title,
        category: r.category,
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
