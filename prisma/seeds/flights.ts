import type { FlightScope, PrismaClient } from "@prisma/client";

/**
 * Seeds the 6 core flights (+ Flight #1 PAID €630, Flight #2 KBV→SIN saving ~€100–€150)
 * and 2 bypass/alternative options grounded strictly in the 100N Andaman schedule & KML Folder 02.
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
      baggageRule: "40L carry-on only (7–10 kg) + ≤100 ml liquids bag",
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
      airline: "Direct / 1-Stop",
      flightNumber: null,
      targetDate: "2027-10-14",
      targetTimeWindow: "Thu Oct 14",
      timezone: "Asia/Bangkok",
      benchmarkPriceNote: "€600 direct/flexible (saves €200–€250 if 1-stop)",
      targetBudgetEur: 600,
      baggageRule: "40L carry-on only (7–10 kg)",
      bookingWindow: "Alert Dec 31, 2026; book Jul – mid-Aug 2027",
      isRecommended: true,
    },
    {
      slug: "reg-flight-2-kbv-sin",
      scope: "REGIONAL_CORE",
      title: "Flight #2: Krabi (KBV) → Singapore (SIN)",
      originIata: "KBV",
      destinationIata: "SIN",
      airline: "Scoot",
      flightNumber: null,
      targetDate: "2027-07-27",
      targetTimeWindow: "Tue Jul 27 (~2h direct)",
      timezone: "Asia/Bangkok",
      benchmarkPriceNote: "~€40–€80 direct Scoot (saves ~€100–€150 vs Koh Samui)",
      targetBudgetEur: 65,
      baggageRule: "10 kg cabin bag FREE!",
      baggageTrapWarning: "Serves as mandatory Thailand 30-day exit proof! Catch sheltered car-ferry + van (2–2.5h) from Ko Lanta.",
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
      targetDate: "2027-07-30",
      targetTimeWindow: "08:00 → 09:30 (2h 30m direct)",
      timezone: "Asia/Singapore",
      benchmarkPriceNote: "Included in €370 4-flight intra-Asia bucket",
      targetBudgetEur: 95,
      baggageRule: "10 kg cabin bag FREE!",
      bookingWindow: "May – Early Jun 2027",
      transitRiskNote: "36m Airport Train straight into Yogyakarta Tugu Station.",
      isRecommended: true,
    },
    {
      slug: "reg-flight-4-lbj-sai",
      scope: "REGIONAL_CORE",
      title: "Flight #4: Labuan Bajo (LBJ) → KUL/SIN → Siem Reap (SAI)",
      originIata: "LBJ",
      destinationIata: "SAI",
      airline: "AirAsia AK311 (via KUL) / Scoot (via SIN)",
      flightNumber: "AK311",
      targetDate: "2027-09-02",
      targetTimeWindow: "Thu Sep 2 (direct AirAsia AK311 day via KUL or Scoot via SIN)",
      timezone: "Asia/Makassar",
      benchmarkPriceNote: "Included in €370 4-flight intra-Asia bucket",
      targetBudgetEur: 120,
      baggageRule: "Verify AirAsia 7 kg cabin limit vs Scoot 10 kg",
      baggageTrapWarning: "Zero Bali backtrack! If exiting via KL, file free MDAC.",
      bookingWindow: "Jul – Mid-Aug 2027",
      isRecommended: true,
    },
    {
      slug: "reg-flight-5-han-lpq",
      scope: "REGIONAL_CORE",
      title: "Flight #5: Hanoi (HAN) → Luang Prabang (LPQ)",
      originIata: "HAN",
      destinationIata: "LPQ",
      airline: "Vietnam Airlines / Lao Airlines",
      flightNumber: null,
      targetDate: "2027-09-27",
      targetTimeWindow: "Mon Sep 27 (1h 10m direct)",
      timezone: "Asia/Ho_Chi_Minh",
      benchmarkPriceNote: "Included in €370 4-flight intra-Asia bucket",
      targetBudgetEur: 90,
      baggageRule: "40L carry-on + ≤100 ml liquids bag",
      transitRiskNote: "Skips brutal 22h mountain sleeper bus; Ha Giang return bus drops right near HAN airport.",
      bookingWindow: "Late Aug – Early Sep 2027 (after Central VN weather check)",
      isRecommended: true,
    },
    {
      slug: "bypass-usm-sin",
      scope: "BYPASS_OPTION",
      title: "Skip-Andaman Fallback: Koh Samui (USM) → Singapore (SIN)",
      originIata: "USM",
      destinationIata: "SIN",
      airline: "Scoot / Bangkok Airways",
      flightNumber: null,
      targetDate: "2027-07-22",
      targetTimeWindow: "Direct ~2h from Koh Samui",
      timezone: "Asia/Bangkok",
      benchmarkPriceNote: "+€100–€150 pricier than Krabi KBV→SIN",
      targetBudgetEur: 165,
      baggageRule: "Check 7–10 kg carry-on allowance before booking",
      bookingWindow: "Backup only if severe monsoon cancels Andaman crossings",
      isRecommended: false,
    },
    {
      slug: "bypass-dli-han",
      scope: "BYPASS_OPTION",
      title: "Storm Bypass: Da Lat (DLI) → Hanoi (HAN)",
      originIata: "DLI",
      destinationIata: "HAN",
      airline: "Domestic VN Carrier",
      flightNumber: null,
      targetDate: "2027-09-11",
      targetTimeWindow: "Typhoon checkpoint fallback",
      timezone: "Asia/Ho_Chi_Minh",
      benchmarkPriceNote: "Trigger only if severe storms hit Hoi An/Hue",
      targetBudgetEur: 70,
      baggageRule: "40L carry-on only",
      bookingWindow: "On the road in Da Lat (Sep 9–11)",
      transitRiskNote: "Skips Hoi An / Hue / Phong Nha if coastal typhoon hits Central Vietnam.",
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
        sourceDoc: "SEA-2027-Bible",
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
