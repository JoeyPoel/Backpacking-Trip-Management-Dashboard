import type { FlightScope, PrismaClient } from "@prisma/client";

/**
 * Seeds the exact 6 flights (7 core rows incl. split #4A + #4B across 1 Singapore transit night)
 * + 1 storm bypass option grounded in the Final Adjusted Solo Trip Plan.
 * Core flight target sum: 630 + 370 + 65 + 110 + 120 + 160 + 145 = €1,600 exact.
 */
export async function seedFlights(
  prisma: PrismaClient,
  tripId: string,
): Promise<Record<string, string>> {
  const flights: Array<{
    slug: string;
    scope: FlightScope;
    title: string;
    originIata: string;
    destinationIata: string;
    airline: string;
    flightNumber: string | null;
    targetDate: string;
    targetTimeWindow: string;
    timezone: string;
    benchmarkPriceNote: string;
    targetBudgetEur: number;
    baggageRule: string;
    baggageTrapWarning?: string;
    bookingWindow: string;
    transitRiskNote?: string;
    bookingUrl?: string;
    bookingStatus?: "BOOKED" | "RESEARCHING" | "ALERT_SET";
    bookedPriceEur?: number;
    isRecommended: boolean;
  }> = [
    {
      slug: "ic-flight-1-ams-bkk",
      scope: "INTERCONTINENTAL_OPTION",
      title: "Flight #1: AMS/DUS → Bangkok (BKK)",
      originIata: "AMS/DUS",
      destinationIata: "BKK",
      airline: "Booked Outbound",
      flightNumber: null,
      targetDate: "2027-07-05",
      targetTimeWindow: "Mon Jul 5 → Tue Jul 6",
      timezone: "Europe/Amsterdam",
      benchmarkPriceNote: "PAID €630",
      targetBudgetEur: 630,
      baggageRule: "40L carry-on only (≤6.7–6.9 kg dry worn-weight) + ≤100 ml liquids",
      transitRiskNote: "Have Flight #2 booked before check-in as Thailand exit proof.",
      bookingWindow: "Already booked",
      bookingStatus: "BOOKED",
      bookedPriceEur: 630,
      isRecommended: true,
    },
    {
      slug: "ic-flight-6-bkk-ams",
      scope: "INTERCONTINENTAL_OPTION",
      title: "Flight #6: Bangkok (BKK) → AMS/DUS",
      originIata: "BKK",
      destinationIata: "AMS/DUS",
      airline: "1-Stop October Return",
      flightNumber: null,
      targetDate: "2027-10-14",
      targetTimeWindow: "Thu Oct 14 (1 day before Fri Oct 15 Ok Phansa)",
      timezone: "Asia/Bangkok",
      benchmarkPriceNote: "~€370 budgeted (1-stop October return fare)",
      targetBudgetEur: 370,
      baggageRule: "40L carry-on only",
      bookingWindow: "On the road (2–6 weeks ahead)",
      isRecommended: true,
    },
    {
      slug: "reg-flight-2-kbv-sin",
      scope: "REGIONAL_CORE",
      title: "Flight #2: Krabi (KBV) → Singapore (SIN)",
      originIata: "KBV",
      destinationIata: "SIN",
      airline: "Scoot",
      flightNumber: "TR685",
      targetDate: "2027-07-29",
      targetTimeWindow: "Thu Jul 29 · 17:25 → 20:20",
      timezone: "Asia/Bangkok",
      benchmarkPriceNote: "~€65 direct Scoot",
      targetBudgetEur: 65,
      baggageRule: "10 kg cabin FREE (Scoot)",
      baggageTrapWarning: "Mandatory Thailand 30-day exit proof! Power bank crisp Wh label, seat pocket only (Jan 1, 2027 ban >100 Wh).",
      bookingWindow: "May – Early Jun 2027",
      isRecommended: true,
    },
    {
      slug: "reg-flight-3-sin-yia",
      scope: "REGIONAL_CORE",
      title: "Flight #3: Singapore (SIN) → Yogyakarta (YIA)",
      originIata: "SIN",
      destinationIata: "YIA",
      airline: "Scoot",
      flightNumber: "TR248",
      targetDate: "2027-08-01",
      targetTimeWindow: "Sun Aug 1 · 08:00 → 09:30 (Indonesia Day 1)",
      timezone: "Asia/Singapore",
      benchmarkPriceNote: "~€110 direct Scoot",
      targetBudgetEur: 110,
      baggageRule: "10 kg cabin FREE (Scoot)",
      transitRiskNote: "36m Airport Train straight into Yogyakarta; Keraton closes Mon so visit Sun <14:00.",
      bookingWindow: "May – Early Jun 2027",
      isRecommended: true,
    },
    {
      slug: "reg-flight-4a-lbj-sin",
      scope: "REGIONAL_CORE",
      title: "Flight #4A: Labuan Bajo (LBJ) → Singapore (SIN)",
      originIata: "LBJ",
      destinationIata: "SIN",
      airline: "Scoot",
      flightNumber: "TR291",
      targetDate: "2027-08-29",
      targetTimeWindow: "Sun Aug 29 · 09:40 → 12:55 (Indonesia Day 29 exit!)",
      timezone: "Asia/Makassar",
      benchmarkPriceNote: "Split Flight #4 total €280 (#4A ~€120 + #4B ~€160)",
      targetBudgetEur: 120,
      baggageRule: "10 kg cabin FREE (avoids AirAsia 7 kg limit!)",
      baggageTrapWarning: "Exits Indonesia cleanly on Day 29 — zero e-VOA extension! Follow with 1n Singapore transit pod + SGAC #2.",
      bookingWindow: "On the road (2–6 weeks ahead)",
      isRecommended: true,
    },
    {
      slug: "reg-flight-4b-sin-sai",
      scope: "REGIONAL_CORE",
      title: "Flight #4B: Singapore (SIN) → Siem Reap (SAI)",
      originIata: "SIN",
      destinationIata: "SAI",
      airline: "Singapore Airlines",
      flightNumber: "SQ164",
      targetDate: "2027-08-30",
      targetTimeWindow: "Mon Aug 30 · 08:25 → 09:40",
      timezone: "Asia/Singapore",
      benchmarkPriceNote: "Split Flight #4 total €280 (#4A ~€120 + #4B ~€160)",
      targetBudgetEur: 160,
      baggageRule: "25 kg checked bag included FREE + 7 kg cabin + personal item",
      baggageTrapWarning: "SIA Jan 1, 2027 >100 Wh power bank ban: crisp Wh label, keep in seat pocket, never overhead or charging in flight.",
      bookingWindow: "On the road (2–6 weeks ahead)",
      isRecommended: true,
    },
    {
      slug: "reg-flight-5-han-lpq",
      scope: "REGIONAL_CORE",
      title: "Flight #5: Hanoi (HAN) → Luang Prabang (LPQ)",
      originIata: "HAN",
      destinationIata: "LPQ",
      airline: "Vietnam Airlines",
      flightNumber: "VN931",
      targetDate: "2027-09-25",
      targetTimeWindow: "Sat Sep 25 · 12:40 → 13:50 (1h 10m direct)",
      timezone: "Asia/Ho_Chi_Minh",
      benchmarkPriceNote: "~€145 direct",
      targetBudgetEur: 145,
      baggageRule: "40L carry-on + ≤100 ml liquids bag",
      transitRiskNote: "1n Hanoi/Noi Bai buffer Fri Sep 24 after Ha Giang return bus arrives ~21:30–23:00.",
      bookingWindow: "On the road (2–6 weeks ahead)",
      isRecommended: true,
    },
    {
      slug: "bypass-dli-han",
      scope: "BYPASS_OPTION",
      title: "Storm Bypass: Da Lat (DLI) → Hanoi (HAN)",
      originIata: "DLI",
      destinationIata: "HAN",
      airline: "Domestic VN Carrier",
      flightNumber: null,
      targetDate: "2027-09-08",
      targetTimeWindow: "Typhoon checkpoint fallback",
      timezone: "Asia/Ho_Chi_Minh",
      benchmarkPriceNote: "Trigger only if severe typhoons hit Hoi An",
      targetBudgetEur: 70,
      baggageRule: "40L carry-on only",
      bookingWindow: "On the road in Da Lat (Sep 6–8)",
      transitRiskNote: "Skips Hoi An / Phong Nha coastal sleeper if severe storms hit Central Vietnam.",
      isRecommended: false,
    },
  ];

  const ids: Record<string, string> = {};
  for (const f of flights) {
    const row = await prisma.flight.upsert({
      where: { slug: f.slug },
      create: {
        tripId,
        slug: f.slug,
        scope: f.scope,
        title: f.title,
        originIata: f.originIata,
        destinationIata: f.destinationIata,
        airline: f.airline,
        flightNumber: f.flightNumber,
        targetDate: f.targetDate,
        targetTimeWindow: f.targetTimeWindow,
        timezone: f.timezone,
        benchmarkPriceNote: f.benchmarkPriceNote,
        targetBudgetEur: f.targetBudgetEur,
        baggageRule: f.baggageRule,
        baggageTrapWarning: f.baggageTrapWarning ?? null,
        bookingWindow: f.bookingWindow,
        transitRiskNote: f.transitRiskNote ?? null,
        bookingUrl: f.bookingUrl ?? null,
        bookingStatus: f.bookingStatus ?? "RESEARCHING",
        bookedPriceEur: f.bookedPriceEur ?? null,
        isRecommended: f.isRecommended,
        verificationStatus: f.bookingStatus === "BOOKED" ? "VERIFIED_IN_DOC" : "NEEDS_LIVE_CHECK",
        sourceDoc: "SEA-2027-Final-Adjusted",
      },
      update: {
        scope: f.scope,
        title: f.title,
        originIata: f.originIata,
        destinationIata: f.destinationIata,
        airline: f.airline,
        flightNumber: f.flightNumber,
        targetDate: f.targetDate,
        targetTimeWindow: f.targetTimeWindow,
        timezone: f.timezone,
        benchmarkPriceNote: f.benchmarkPriceNote,
        targetBudgetEur: f.targetBudgetEur,
        baggageRule: f.baggageRule,
        baggageTrapWarning: f.baggageTrapWarning ?? null,
        bookingWindow: f.bookingWindow,
        transitRiskNote: f.transitRiskNote ?? null,
        bookingUrl: f.bookingUrl ?? null,
        isRecommended: f.isRecommended,
      },
    });
    ids[f.slug] = row.id;
  }
  return ids;
}
