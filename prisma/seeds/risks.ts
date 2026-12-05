import {
  RiskCategory,
  RiskSeverity,
  RiskStatus,
  VerificationStatus,
  type PrismaClient,
} from "@prisma/client";

/**
 * Seeds the complete Risk, Closure, Holiday & Plan B register from the feasibility audit idempotently.
 * Preserves user-updated RiskStatus and notes on reseed.
 */
export async function seedRisks(
  prisma: PrismaClient,
  tripId: string,
  stageIds: Record<string, string>,
): Promise<void> {
  const risks = [
    {
      slug: "risk-thailand-30d-reversion",
      title: "Thailand 30-Day Visa-Free Reversion & Onward Exit Proof",
      category: RiskCategory.VISA_BORDER,
      severity: RiskSeverity.CRITICAL,
      status: RiskStatus.MITIGATED,
      countryCode: "TH",
      affectedDates: "Jul 6 – Jul 27, 2027 (22 inclusive calendar days)",
      affectedStops: "Bangkok, Chiang Mai, Pai, Koh Phangan, Koh Tao, Hat Yai",
      verifiedRule:
        "Thailand shortened visa-free stays from 60d back to 30d effective Sep 15, 2026. Airlines/immigration may demand verifiable onward exit within 30d + 20,000 THB equivalent.",
      builtInMitigation: "Stay is 22 inclusive calendar days (+8d margin) + free TDAC submitted Jul 3–6.",
      planBAction:
        "Carry a verifiable onward flight reservation out of Thailand within 30 days at AMS/DUS check-in if departing Thailand overland via Hat Yai rail.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://tdac.immigration.go.th",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
    },
    {
      slug: "risk-indonesia-c1-vs-evoa",
      title: "Indonesia C1 60-Day e-Visa Tariff Conflict (IDR 1.0M vs 1.5M) & Biometric Extension Ban",
      category: RiskCategory.VISA_BORDER,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: "ID",
      affectedDates: "Aug 20 – Sep 21, 2027 (33 inclusive calendar days)",
      affectedStops: "All Indonesia stops (Yogyakarta → Bali Farewell)",
      verifiedRule:
        "Since Jun 1, 2025 (SE IMI-417), B1 e-VOA extensions require in-person biometric visits + surrendering passport for 5–7 working days. Official evisa.imigrasi.go.id pages list both IDR 1.0M (~€50) and IDR 1.5M (~€75) for C1 (3-mo bank statement ≥$2,000 USD required).",
      builtInMitigation:
        "77n Master Plan uses C1 online e-Visa (33/60d, +27d margin; zero immigration office visits). +€25 modular tariff buffer modeled.",
      planBAction:
        "Switch to the 73-Night Zero-Extension Plan B (29 inclusive days on B1 30-day e-VOA IDR 500k, returning Fri Sep 17, €4,781.26 base).",
      planBDeltaEur: 25,
      liveCheckUrl: "https://evisa.imigrasi.go.id",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
    },
    {
      slug: "risk-southern-thailand-rail-advisory",
      title: "Southern Thailand Rail Border (NL Code Yellow vs UK FCDO Warning)",
      category: RiskCategory.SECURITY_ADVISORY,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: "TH",
      affectedDates: "Jul 26 – Jul 27, 2027",
      affectedStops: "Hat Yai Transit → Padang Besar → Penang",
      verifiedRule:
        "NederlandWereldwijd (Nov 27, 2026) applies Code Orange to Yala, Pattani, Narathiwat & 4 eastern Songkhla districts (Chana, Na Thawi, Thepha, Saba Yoi), leaving Hat Yai & Sadao rail corridor at Code Yellow. UK FCDO advises against the Hat Yai–Padang Besar rail line.",
      builtInMitigation:
        "Under NL Code Yellow, standard Dutch travel insurance remains valid. Re-check NederlandWereldwijd before Jul 26.",
      planBAction:
        "Trigger +€50 Flight Bypass: ferry+van Koh Tao → Phuket/Krabi (1n), then direct HKT→PEN or KBV→KUL flight (100% avoids southern border rail).",
      planBDeltaEur: 50,
      liveCheckUrl: "https://www.nederlandwereldwijd.nl/reisadvies/thailand",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
    },
    {
      slug: "risk-middle-east-code-orange",
      title: "Middle East Airspace / Saudia Jeddah Code Orange Advisory",
      category: RiskCategory.SECURITY_ADVISORY,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: null,
      affectedDates: "Jul 5 & Sep 21, 2027 (Intercontinental Flights)",
      affectedStops: "Outbound & Return Intercontinental Flights",
      verifiedRule:
        "Saudi Arabia reverted to NL Code Orange as of Oct 9, 2026 (UAE/Qatar/Oman returned to Code Yellow Sep–Oct 2026). Dutch travel insurers commonly limit/deny cover during Code Orange.",
      builtInMitigation: "Plan excludes Saudia/Jeddah connections despite low historical averages.",
      planBAction:
        "Favor non-Gulf carriers (EVA Air, Singapore Airlines, KLM, China Southern, Turkish) whenever within €50–€80 of Gulf hubs; re-check NederlandWereldwijd before Jan–Feb booking.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://www.nederlandwereldwijd.nl/reisadvies/reisadviezen-kleurcodes",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
    },
    {
      slug: "risk-dutch-60d-insurance-cutoff",
      title: "Dutch 60-Day Continuous Travel Insurance Cutoff (Days 61–80 Uninsured)",
      category: RiskCategory.INSURANCE_LEGAL,
      severity: RiskSeverity.CRITICAL,
      status: RiskStatus.OPEN,
      countryCode: null,
      affectedDates: "Days 61–80 (Sep 3 – Sep 22, 2027)",
      affectedStops: "Bali Ubud → Nusa Penida → Gili T → Rinjani → Komodo → Return",
      verifiedRule:
        "Standard Dutch doorlopende reisverzekeringen expire after 60 consecutive days abroad, leaving the final 20 days (incl. Rinjani & Komodo) completely uninsured.",
      builtInMitigation:
        "Bind Allianz Globetrotter World (€107.87 for 3 mos w/ <27yo discount; covers hiking ≤4,500m & diving ≤40m + €50k rescue) or 180-day ANWB in May 2027.",
      planBAction: "Never rely on a standard 60-day policy; verify policy end date ≥ Sep 25, 2027.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://www.reisverzekering-direct.nl/wat-is-allianz-globetrotter-reisverzekering/",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
    },
    {
      slug: "risk-scooter-cat-a-trap",
      title: "110–155cc Scooter Dutch Category A License & IRB Insurance Void",
      category: RiskCategory.INSURANCE_LEGAL,
      severity: RiskSeverity.CRITICAL,
      status: RiskStatus.MITIGATED,
      countryCode: null,
      affectedDates: "Entire 80-Day Trip",
      affectedStops: "Pai, Koh Phangan, Koh Tao, Bali, Nusa Penida",
      verifiedRule:
        "Asian rental scooters are 110–155cc motorcycles. Dutch Cat. B/AM is legally invalid; crashing without Dutch Cat. A + matching ANWB IRB (1968 €24.95 TH/ID; 1949 €18.95 MY/SG) voids Dutch medical insurance.",
      builtInMitigation:
        "Zero self-drive scooters in the itinerary: uses GrabBike/Gojek, hostel-shared day drivers, bicycles on Gili T/Penang, and shared Pai tour.",
      planBAction: "Only ride if holding full Dutch Cat. A + both IRBs; otherwise strictly passenger/driver.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://www.anwb.nl/auto/rijbewijs/het-rijbewijs/internationaal-rijbewijs",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
    },
    {
      slug: "risk-bromo-level2-wildfire",
      title: "Mount Bromo Level II (1 km Crater Closure), Online-Only Fine & Wildfires",
      category: RiskCategory.VOLCANO_WILDFIRE,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: "ID",
      affectedDates: "Aug 23 – Aug 24, 2027",
      affectedStops: "Cemoro Lawang (Mount Bromo)",
      verifiedRule:
        "Erupted Nov 5, 2026 (Level II Waspada: 1 km crater rim closed; viewpoints open). 2026 dry-season wildfires closed Bromo Aug 8–20 & Sep 12–18. Online-only e-ticket (5× fine without).",
      builtInMitigation:
        "DIY 03:00 walk to King Kong Hill (outside park boundary), pre-book bromotenggersemeru.id, keep Cemoro Lawang lodging cancellable.",
      planBAction: "If wildfire closes Bromo T-72h, skip directly Yogyakarta → Banyuwangi via KAI train and add 1 buffer day to Bali/Ubud.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://bromotenggersemeru.id",
      verificationStatus: VerificationStatus.CONDITIONAL_WEATHER_HAZARD,
    },
    {
      slug: "risk-ijen-clean-friday-gas-fire",
      title: "Kawah Ijen Clean Fridays, Sulfur Gas, Wildfire & Mandatory Clinic Cert",
      category: RiskCategory.VOLCANO_WILDFIRE,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: "ID",
      affectedDates: "Aug 25, 2027 (Clean Fridays: Aug 6 & Sep 3)",
      affectedStops: "Banyuwangi (Kawah Ijen)",
      verifiedRule:
        "Closed 1st Friday monthly. Requires cashless IDR 150k non-refundable online ticket + health cert ≤3d old (24h clinics IDR 25k–60k). Sulfur gas can restrict crater floor; Sep 4–27, 2026 fire closed Ijen.",
      builtInMitigation:
        "Scheduled Wed Aug 25 (clear of both Clean Fridays) via all-in IDR 450k tour w/ 24h free cancellation + clinic stop.",
      planBAction: "Cancel ≥24h ahead if wildfire/gas closes crater and cross Ketapang→Gilimanuk early into Bali.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://safarimatetour.com/guides/ijen-blue-fire-guide/",
      verificationStatus: VerificationStatus.CONDITIONAL_WEATHER_HAZARD,
    },
    {
      slug: "risk-rinjani-quota-fire",
      title: "Mount Rinjani 2026 SOP (240/d Foreign Cap) & Late-Season Wildfires",
      category: RiskCategory.VOLCANO_WILDFIRE,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.MONITORING,
      countryCode: "ID",
      affectedDates: "Sep 9 – Sep 12, 2027",
      affectedStops: "Mount Rinjani 3D2N Trek",
      verifiedRule:
        "400/day global (240/d foreign) cap sells out 2–3w out; mandatory IDR 290k rescue ins., RTMB guide (1:4), medical check ≤1d prior. Late-Sep 2026 fires closed Senaru/Torean while keeping Sembalun open.",
      builtInMitigation: "Book late Jun 2027; acclimatize 1n at base village; verify trail status 1 week prior.",
      planBAction: "Ascend & descend via Sembalun if Senaru/Torean closes, or pivot to Kuta Lombok surf/chill days.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://greenrinjani.com/mount-rinjani-trekking-rules/",
      verificationStatus: VerificationStatus.CONDITIONAL_WEATHER_HAZARD,
    },
    {
      slug: "risk-holiday-closure-collisions",
      title: "2027 Holiday & Weekly Closure Map (Full Moon, Canopy, Java Mondays, SG/MY/ID)",
      category: RiskCategory.HOLIDAY_CLOSURE,
      severity: RiskSeverity.MEDIUM,
      status: RiskStatus.MITIGATED,
      countryCode: null,
      affectedDates: "Jul 18–20, Aug 6, Aug 9, Aug 15–17, Aug 23",
      affectedStops: "Koh Phangan, Taman Negara, Malacca, Singapore, Yogyakarta",
      verifiedRule:
        "Asalha Bucha/Khao Phansa dry days Jul 18–19 shift Full Moon to Tue Jul 20; Taman Negara Canopy closed Fridays; SG National Day Aug 9; MY Maulidur Rasul Aug 15–16; ID Independence Day Aug 17; Java Prambanan/Keraton/Taman Sari closed Mondays.",
      builtInMitigation:
        "Every single collision is already engineered out: 4n Phangan captures Tue Jul 20; Canopy done Sat Aug 7; SG entered Aug 17 midweek; Yogyakarta toured Sat–Sun & transit Mon Aug 23.",
      planBAction: "Double-check Full Moon sneakers rule (200 THB cash) and arrive PERHILITAN counter before 18:00 Thu Aug 5.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://www.fullmoonpartythailand.com/dates",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
    },
    {
      slug: "risk-pai-tubing-rainy-season",
      title: "Pai Tipsy / Jungle Tubing Rainy-Season River Safety & Chiang Mai Trail Closures",
      category: RiskCategory.WEATHER_SEASONAL,
      severity: RiskSeverity.MEDIUM,
      status: RiskStatus.MONITORING,
      countryCode: "TH",
      affectedDates: "Jul 11 – Jul 17, 2027",
      affectedStops: "Chiang Mai & Pai",
      verifiedRule:
        "Kew Mae Pan closed Jun 1–Oct 31; Doi Luang Chiang Dao closed outside Nov–Mar; Pai tubing (Tue/Fri, 450 THB) pauses when river currents are unsafe.",
      builtInMitigation:
        "Hike Pha Dok Siew (open in July) + Monk's Trail to Wat Pha Lat; anchor Pai around Nam Lod Cave, Sai Ngam Hot Springs & Pai Canyon.",
      planBAction: "If Fri Jul 16 tubing cancels for high water, swap to Pai waterfalls, cafés & Nolo Hub taco buffet (150 THB).",
      planBDeltaEur: 0,
      liveCheckUrl: "https://nolohub.com/pai/tipsy-tubing",
      verificationStatus: VerificationStatus.CONDITIONAL_WEATHER_HAZARD,
    },
    {
      slug: "risk-atm-cash-traps",
      title: "Cash-Only & ATM Traps (Kuala Tahan Zero ATMs, Puri Garden, Uluwatu, Passport Deposit)",
      category: RiskCategory.MONEY_LOGISTICS,
      severity: RiskSeverity.HIGH,
      status: RiskStatus.OPEN,
      countryCode: null,
      affectedDates: "Entire Trip (esp. Aug 5, Aug 30–31, Sep 1–4, Sep 6–9)",
      affectedStops: "Thailand ATMs, Kuala Tahan, Uluwatu, Puri Garden Ubud, Gili T",
      verifiedRule:
        "Kuala Tahan has NO ATMs; Puri Garden Ubud is CASH ONLY; My Mate's Place holds passports; Uluwatu/Bukit Grab/Gojek union-blocked; Thai ATM Visa 250 THB vs MC 350 THB (AEON 150 THB); MY ATM RM 12 vs RM 0 conflict; ID Mandiri IDR 50k vs BNI/Maybank/Danamon free.",
      builtInMitigation:
        "Mandatory RM 500+ withdrawal at 16:00 Jerantut ATM stop; bring IDR cash to Ubud; avoid My Mate's Place; split Bukit day driver; carry Visa + Mastercard & decline DCC.",
      planBAction: "Verify Malaysian ATM on-screen fee prompt before confirming; always use Indonesian bank-branch ATMs.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://wise.com/gb/blog/atms-in-thailand",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
    },
    {
      slug: "risk-wanua-2027-schedule",
      title: "Wanua Adventure 2027 Tariff Unpublished & Directory Day Discrepancy",
      category: RiskCategory.MONEY_LOGISTICS,
      severity: RiskSeverity.MEDIUM,
      status: RiskStatus.MONITORING,
      countryCode: "ID",
      affectedDates: "Sep 14 – Sep 17, 2027",
      affectedStops: "Komodo 4D3N Liveaboard",
      verifiedRule:
        "Official site lists Sat/Sun/Tue/Wed/Fri sailings (2026 Deck IDR 3.5M / Cabin 4.0M) while 3rd-party directory lists Sun/Mon/Tue/Thu/Fri. 2027 tariff unpublished as of Dec 2026; Kuta Lombok incurs early pickup fee.",
      builtInMitigation:
        "Tue Sep 14 is confirmed on BOTH schedules (Sat Sep 11 73n confirmed on official site); 2n Labuan Bajo buffer absorbs any 24h sea delay.",
      planBAction: "Confirm 2027 tariff & Kuta pickup via WhatsApp +62 81-355-77-66-77 in June 2027.",
      planBDeltaEur: 0,
      liveCheckUrl: "https://wanuaadventure.com/4days-3nights-lombok-to-flores/",
      verificationStatus: VerificationStatus.NEEDS_LIVE_CHECK,
    },
    {
      slug: "risk-health-dengue-rabies",
      title: "Dengue (Qdenga Restricted in NL) & Rabies Exposure",
      category: RiskCategory.HEALTH,
      severity: RiskSeverity.MEDIUM,
      status: RiskStatus.OPEN,
      countryCode: null,
      affectedDates: "May 2027 Prep & Entire Trip",
      affectedStops: "Batu Caves, Ubud Monkey Forest, Bali/Lombok",
      verifiedRule:
        "LUMC restricts Qdenga dengue vaccine to travelers with prior confirmed dengue >1 year ago. High stray-dog/monkey exposure in Bali, Lombok & Batu Caves.",
      builtInMitigation:
        "Pack 30–50% DEET for daytime bites; discuss optional 2-dose Rabies PrEP (+€190) at GGD in May 2027; never touch/feed monkeys.",
      planBAction: "Audit 2027 aanvullende zorgverzekering before Dec 31, 2026 to reimburse €100–€250 of vaccine costs.",
      planBDeltaEur: 190,
      liveCheckUrl: "https://www.vaccinatiepolilumc.nl/nieuws/qdenga-tekort/",
      verificationStatus: VerificationStatus.VERIFIED_IN_DOC,
    },
  ];

  for (const r of risks) {
    const stageId = r.countryCode ? (stageIds[r.countryCode] ?? null) : null;
    const existing = await prisma.riskAndPlanB.findUnique({ where: { slug: r.slug } });
    if (existing) {
      await prisma.riskAndPlanB.update({
        where: { slug: r.slug },
        data: {
          tripId,
          title: r.title,
          category: r.category,
          severity: r.severity,
          countryCode: r.countryCode,
          stageId,
          affectedDates: r.affectedDates,
          affectedStops: r.affectedStops,
          verifiedRule: r.verifiedRule,
          builtInMitigation: r.builtInMitigation,
          planBAction: r.planBAction,
          planBDeltaEur: r.planBDeltaEur,
          liveCheckUrl: r.liveCheckUrl,
          verificationStatus: r.verificationStatus,
          sourceDoc: "Audit.docx",
        },
      });
    } else {
      await prisma.riskAndPlanB.create({
        data: {
          tripId,
          slug: r.slug,
          title: r.title,
          category: r.category,
          severity: r.severity,
          status: r.status,
          countryCode: r.countryCode,
          stageId,
          affectedDates: r.affectedDates,
          affectedStops: r.affectedStops,
          verifiedRule: r.verifiedRule,
          builtInMitigation: r.builtInMitigation,
          planBAction: r.planBAction,
          planBDeltaEur: r.planBDeltaEur,
          liveCheckUrl: r.liveCheckUrl,
          verificationStatus: r.verificationStatus,
          sourceDoc: "Audit.docx",
        },
      });
    }
  }
}
