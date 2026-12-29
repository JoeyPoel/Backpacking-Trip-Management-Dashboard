import type { TripImportInput } from "./trip-import-schema";

export interface PromptBuilderInput {
  destinations: string;
  datesOrDuration: string;
  budgetTarget: string;
  travelStyle: string;
  passportCountry: string;
  apiBaseUrl: string;
}

/**
 * Generates an all-in-one multi-phase AI prompt that walks any LLM through feasibility auditing,
 * strict JSON generation matching `tripImportSchema`, and posting to `POST /api/trips/import`.
 */
export function buildMasterTripPlannerPrompt(input: PromptBuilderInput): string {
  const endpoint = `${input.apiBaseUrl.replace(/\/$/, "")}/api/trips/import`;
  return `You are a Principal Travel Logistics Architect and Feasibility Auditor.
Plan a complete, zero-hallucination trip for me and output a single JSON payload ready for my Trip Command Center.

## TRIP BRIEF
- Destinations / Route: ${input.destinations}
- Dates / Duration: ${input.datesOrDuration}
- Budget Target: ${input.budgetTarget}
- Travel Style & Pace: ${input.travelStyle}
- Passport & Residence: ${input.passportCountry}

## MANDATORY PLANNING PHASES (EXECUTE IN ORDER BEFORE WRITING JSON)
1. **Seasonality & Route Flow**: Check monsoon, typhoons, snow/heat closures, and order stops geographically to minimize backtracking.
2. **Visas, Entry Cards & Holidays**: Verify exact inclusive calendar day counts (arrival day = Day 1), visa limits, official gov arrival-card URLs (\`isOfficialGov: true\` + anti-scam warnings), and public holiday / weekly monument closures.
3. **Transport & Realistic Pacing**: Include every flight, train, ferry, and shuttle with hub names, schedules, baggage rules, and realistic buffer times.
4. **4-Pillar Budget & Modular Deltas**: Break down costs into \`PRE_TRIP_FIXED\`, \`INTRA_ASIA_TRANSPORT\`, \`HEADLINE_ACTIVITIES\`, and \`DAILY_LIVING_ATM\`, plus modular \`ADD_ON\` / \`RESERVE\` / \`CASHBACK\` toggles.
5. **Risks, Cash Traps & Plan Bs**: Tag uncertain prices or seasonal hazards with \`verificationStatus\` (\`VERIFIED_IN_DOC\`, \`NEEDS_LIVE_CHECK\`, \`CONDITIONAL_WEATHER_HAZARD\`, \`ESTIMATE_IN_DOC\`), preserve ATM/cash-only warnings, and attach executable Plan Bs.

## STRICT OUTPUT FORMAT
Return ONLY valid JSON (or a single \`\`\`json block followed by the exact POST command) matching this exact structure:
\`\`\`json
{
  "activate": true,
  "mode": "upsert",
  "trip": {
    "slug": "lowercase-hyphen-slug",
    "title": "Human-Readable Trip Title",
    "subtitle": "Country 1 · Country 2 (Month Dates, Year)",
    "regionLabel": "Region Name",
    "coverImage": "/images/destinations/komodo-rinjani.webp",
    "homeCurrency": "EUR",
    "outboundDate": "YYYY-MM-DD",
    "arrivalGroundDate": "YYYY-MM-DD",
    "returnDepartDate": "YYYY-MM-DD",
    "returnLandNlDate": "YYYY-MM-DD",
    "totalNights": 14,
    "totalDaysDoorToDoor": 15,
    "baseBudgetEur": 1850,
    "reserveEur": 150,
    "primaryVisaSummary": "Visa-Free / e-Visa rule summary",
    "fxRates": { "EUR": 1, "USD": 1.08 },
    "fxReferenceDate": "2026-12-04"
  },
  "stages": [
    {
      "countryCode": "JP",
      "name": "Japan",
      "entryDate": "YYYY-MM-DD",
      "exitDate": "YYYY-MM-DD",
      "nights": 14,
      "inclusiveCalendarDays": 15,
      "visaType": "90-Day Visa-Free + Visit Japan Web",
      "visaLimitDays": 90,
      "arrivalCardName": "Visit Japan Web",
      "arrivalCardUrl": "https://services.digital.go.jp/en/visit-japan-web/",
      "arrivalCardWindow": "Submit <=72h prior",
      "dailyLivingRateEur": 65,
      "atmRules": "7-Bank & Lawson ATMs accept foreign cards; decline DCC.",
      "criticalCaveats": "Keep passport valid; reserve Shinkansen oversized luggage seats.",
      "verificationStatus": "VERIFIED_IN_DOC"
    }
  ],
  "stops": [
    {
      "slug": "tokyo",
      "countryCode": "JP",
      "title": "Tokyo",
      "location": "Shinjuku / Asakusa, Tokyo",
      "category": "CITY_CULTURE",
      "startDate": "YYYY-MM-DD",
      "endDate": "YYYY-MM-DD",
      "nights": 4,
      "timezone": "Asia/Tokyo",
      "recommendedHostels": [{ "name": "Social Hostel Example", "priceRange": "~€28/n" }],
      "priceRangeNote": "~€25–€35/n",
      "operationalWarnings": ["Book teamLab / Shibuya Sky 2 weeks ahead"],
      "verificationStatus": "VERIFIED_IN_DOC"
    }
  ],
  "days": [
    {
      "dayNumber": 1,
      "date": "YYYY-MM-DD",
      "dayOfWeek": "Mon",
      "stopSlug": "tokyo",
      "countryCode": "JP",
      "timezone": "Asia/Tokyo",
      "title": "Arrive Tokyo & Omoide Yokocho",
      "summary": "Land, pick up IC card, evening alley street food.",
      "isTransitDay": true,
      "activities": [
        {
          "timeSlot": "19:00",
          "title": "Shinjuku street food walk",
          "category": "SIGHT",
          "eurCost": 15,
          "verificationStatus": "ESTIMATE_IN_DOC"
        }
      ]
    }
  ],
  "flights": [],
  "transitLegs": [],
  "todos": [
    {
      "title": "Book intercontinental flight",
      "description": "Compare 1-stop vs direct fares with checked bag.",
      "phase": "FLIGHT_LOCK",
      "dueDate": "YYYY-MM-DD",
      "windowLabel": "3–5 mos prior",
      "priority": "HIGH"
    }
  ],
  "links": [],
  "risks": [],
  "budgetItems": [
    {
      "pillar": "PRE_TRIP_FIXED",
      "title": "Round-trip / Open-jaw Flight",
      "localPriceText": "€800",
      "plannedEur": 800
    }
  ],
  "scenarioToggles": [
    {
      "title": "8% Contingency Reserve",
      "description": "Buffer for FX & last-minute changes",
      "kind": "RESERVE",
      "deltaEur": 150,
      "isEnabled": true
    }
  ],
  "notes": []
}
\`\`\`

## IMPORT COMMAND (INCLUDE AT THE END OF YOUR REPLY)
If you have shell/HTTP tools, POST the JSON directly to \`${endpoint}\`. Otherwise give me the PowerShell / curl command:
\`\`\`bash
curl -X POST "${endpoint}" -H "Content-Type: application/json" -d @trip.json
\`\`\``;
}

/**
 * Generates an AI Adjustment Prompt containing the live exported tour JSON and `PATCH /api/trips/[id]/adjust` spec.
 */
export function buildTripAdjustmentPrompt(input: {
  tripId: string;
  tripTitle: string;
  exportedJson: string;
  userChangeRequest: string;
  apiBaseUrl: string;
}): string {
  const endpoint = `${input.apiBaseUrl.replace(/\/$/, "")}/api/trips/${input.tripId}/adjust`;
  return `You are updating an existing saved tour inside my Trip Command Center: "${input.tripTitle}" (ID: ${input.tripId}).

## REQUESTED ADJUSTMENT
${input.userChangeRequest}

## NON-DESTRUCTIVE RULES
- Output ONLY a compact JSON patch matching \`tripAdjustSchema\` below.
- Preserve existing booked hostels, PNR confirmation codes, and paid budget lines.
- Only include fields/arrays that need to be added or updated.

## PATCH SCHEMA
\`\`\`json
{
  "summaryNote": "Short explanation of what changed",
  "updateTrip": { "subtitle": "...", "baseBudgetEur": 0, "notes": "..." },
  "addStages": [],
  "addStops": [],
  "updateStops": [
    { "slug": "existing-stop-slug", "nights": 4, "operationalWarnings": ["Updated note"] }
  ],
  "removeStopSlugs": [],
  "upsertDays": [],
  "addActivities": [
    {
      "date": "YYYY-MM-DD",
      "timeSlot": "09:00",
      "title": "New activity title",
      "category": "SIGHT",
      "eurCost": 20,
      "operationalWarning": "Optional note"
    }
  ],
  "addFlights": [],
  "addTransitLegs": [],
  "addTodos": [],
  "addLinks": [],
  "addRisks": [],
  "addBudgetItems": [],
  "addNotes": []
}
\`\`\`

## APPLY COMMAND
POST / PATCH this JSON to \`PATCH ${endpoint}\`:
\`\`\`bash
curl -X PATCH "${endpoint}" -H "Content-Type: application/json" -d @patch.json
\`\`\`

## CURRENT SAVED TOUR JSON (READ-ONLY CONTEXT)
\`\`\`json
${input.exportedJson}
\`\`\``;
}

/**
 * Verified 10-day Japan Autumn demo payload matching `tripImportSchema` for 1-click testing in AI Studio.
 */
export const SAMPLE_JAPAN_DEMO_TRIP: TripImportInput = {
  activate: true,
  mode: "upsert",
  trip: {
    slug: "japan-autumn-demo",
    title: "Japan Golden Route Autumn",
    subtitle: "Tokyo · Hakone · Kyoto · Osaka (Nov 4 – Nov 14, 2027)",
    regionLabel: "East Asia",
    coverImage: "/images/destinations/chiang-mai.webp",
    homeCurrency: "EUR",
    outboundDate: "2027-11-04",
    arrivalGroundDate: "2027-11-05",
    returnDepartDate: "2027-11-14",
    returnLandNlDate: "2027-11-14",
    totalNights: 9,
    totalDaysDoorToDoor: 11,
    baseBudgetEur: 1945,
    reserveEur: 150,
    primaryVisaSummary: "90-Day Visa-Free (Dutch Passport) + free Visit Japan Web QR",
    fxRates: { EUR: 1, JPY: 162.5, USD: 1.0801 },
    fxReferenceDate: "2026-12-04",
    notes: "Sample multi-tour import demonstrating dynamic country colors, per-activity photos, and AI adjustments.",
  },
  stages: [
    {
      countryCode: "JP",
      name: "Japan",
      entryDate: "2027-11-05",
      exitDate: "2027-11-14",
      nights: 9,
      inclusiveCalendarDays: 10,
      visaType: "90-Day Visa-Free + Visit Japan Web",
      visaLimitDays: 90,
      arrivalCardName: "Visit Japan Web",
      arrivalCardUrl: "https://services.digital.go.jp/en/visit-japan-web/",
      arrivalCardWindow: "Submit Nov 2–5, 2027",
      dailyLivingRateEur: 72,
      atmRules: "7-Bank (7-Eleven) & Lawson ATMs support foreign Visa/Mastercard; always select JPY.",
      criticalCaveats: "Book Shinkansen oversized-baggage seats if carrying >160 cm luggage.",
      verificationStatus: "VERIFIED_IN_DOC",
    },
  ],
  stops: [
    {
      slug: "tokyo",
      countryCode: "JP",
      title: "Tokyo",
      location: "Asakusa & Shinjuku, Tokyo",
      category: "CITY_CULTURE",
      startDate: "2027-11-05",
      endDate: "2027-11-08",
      nights: 3,
      timezone: "Asia/Tokyo",
      recommendedHostels: [
        { name: "Nui. Hostel & Bar Lounge", priceRange: "~€30/n" },
        { name: "Citan Hostel", priceRange: "~€28/n" },
      ],
      priceRangeNote: "~€28–€35/n",
      operationalWarnings: ["Add digital Suica to Apple Wallet or buy Welcome Suica at Narita/Haneda"],
      verificationStatus: "VERIFIED_IN_DOC",
    },
    {
      slug: "hakone",
      countryCode: "JP",
      title: "Hakone (Mt. Fuji Views)",
      location: "Hakone-Yumoto, Kanagawa",
      category: "MOUNTAIN_TREK",
      startDate: "2027-11-08",
      endDate: "2027-11-09",
      nights: 1,
      timezone: "Asia/Tokyo",
      recommendedHostels: [{ name: "Emblem Flow Hakone", priceRange: "~€45/n" }],
      priceRangeNote: "~€40–€55/n",
      operationalWarnings: ["Check Odakyu Hakone Freepass; clear Mt. Fuji views best before 09:30"],
      verificationStatus: "CONDITIONAL_WEATHER_HAZARD",
    },
    {
      slug: "kyoto",
      countryCode: "JP",
      title: "Kyoto",
      location: "Gion & Kawaramachi, Kyoto",
      category: "CITY_CULTURE",
      startDate: "2027-11-09",
      endDate: "2027-11-12",
      nights: 3,
      timezone: "Asia/Tokyo",
      recommendedHostels: [
        { name: "Piece Hostel Sanjo", priceRange: "~€30/n" },
        { name: "Len Kyoto Kawaramachi", priceRange: "~€27/n" },
      ],
      priceRangeNote: "~€27–€34/n",
      operationalWarnings: ["Visit Fushimi Inari & Arashiyama Bamboo Grove before 07:30"],
      verificationStatus: "VERIFIED_IN_DOC",
    },
    {
      slug: "osaka",
      countryCode: "JP",
      title: "Osaka (Dotonbori & KIX Return)",
      location: "Namba, Osaka",
      category: "CITY_CULTURE",
      startDate: "2027-11-12",
      endDate: "2027-11-14",
      nights: 2,
      timezone: "Asia/Tokyo",
      recommendedHostels: [{ name: "The Pax Hostel", priceRange: "~€25/n" }],
      priceRangeNote: "~€24–€30/n",
      operationalWarnings: ["Nankai Rapi:t express Namba → KIX airport takes 38 min"],
      verificationStatus: "VERIFIED_IN_DOC",
    },
  ],
  days: [
    {
      dayNumber: 1,
      date: "2027-11-05",
      dayOfWeek: "Fri",
      stopSlug: "tokyo",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Arrive Tokyo — Senso-ji & Omoide Yokocho",
      summary: "Land Tokyo, Narita Express / Monorail into town, evening street food alley.",
      isTransitDay: true,
      activities: [
        { timeSlot: "18:30", title: "Omoide Yokocho & Shinjuku street food stalls", category: "SIGHT", eurCost: 18 },
      ],
    },
    {
      dayNumber: 2,
      date: "2027-11-06",
      dayOfWeek: "Sat",
      stopSlug: "tokyo",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Asakusa Temples, Shibuya Crossing & Golden Gai",
      summary: "Morning Senso-ji temple, Harajuku Meiji Shrine, sunset Shibuya Sky.",
      activities: [
        { timeSlot: "08:30", title: "Senso-ji Temple & Meiji Jingu Shrine walk", category: "SIGHT" },
        { timeSlot: "20:00", title: "Golden Gai & Shibuya nightlife", category: "PARTY", eurCost: 25 },
      ],
    },
    {
      dayNumber: 3,
      date: "2027-11-07",
      dayOfWeek: "Sun",
      stopSlug: "tokyo",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Tsukiji Outer Market & Yanaka Old Town",
      summary: "Morning seafood market breakfast and relaxed café stroll.",
      activities: [
        { timeSlot: "09:00", title: "Tsukiji Outer Market hawker breakfast", category: "SIGHT", eurCost: 16 },
      ],
    },
    {
      dayNumber: 4,
      date: "2027-11-08",
      dayOfWeek: "Mon",
      stopSlug: "hakone",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Romancecar Train → Hakone Open-Air Loop & Onsen",
      summary: "Morning train to Hakone, ropeway over Owakudani valley, Lake Ashi boat.",
      isTransitDay: true,
      activities: [
        { timeSlot: "08:30", title: "Odakyu Romancecar train to Hakone + Ropeway", category: "TRANSIT", eurCost: 38 },
        { timeSlot: "17:00", title: "Volcanic hot spring onsen recovery", category: "RECOVERY" },
      ],
    },
    {
      dayNumber: 5,
      date: "2027-11-09",
      dayOfWeek: "Tue",
      stopSlug: "kyoto",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Shinkansen Odawara → Kyoto & Pontocho Alley",
      summary: "Bullet train west to Kyoto, afternoon Kiyomizu-dera, Pontocho dinner.",
      isTransitDay: true,
      activities: [
        { timeSlot: "09:30", title: "Tokaido Shinkansen train to Kyoto", category: "TRANSIT", eurCost: 78 },
        { timeSlot: "19:00", title: "Pontocho Alley & Nishiki Market dinner", category: "SIGHT", eurCost: 22 },
      ],
    },
    {
      dayNumber: 6,
      date: "2027-11-10",
      dayOfWeek: "Wed",
      stopSlug: "kyoto",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Dawn Fushimi Inari Hike & Gion",
      summary: "06:30 hike through thousands of vermilion torii gates up Mt. Inari.",
      activities: [
        { timeSlot: "06:30", title: "Fushimi Inari mountain trail hike", category: "HIKE" },
      ],
    },
    {
      dayNumber: 7,
      date: "2027-11-11",
      dayOfWeek: "Thu",
      stopSlug: "kyoto",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Arashiyama Bamboo Grove & Kinkaku-ji",
      summary: "Early morning Arashiyama river & autumn foliage temple circuit.",
      activities: [
        { timeSlot: "07:30", title: "Arashiyama Bamboo & Tenryu-ji garden", category: "SIGHT", eurCost: 12 },
      ],
    },
    {
      dayNumber: 8,
      date: "2027-11-12",
      dayOfWeek: "Fri",
      stopSlug: "osaka",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "JR Rapid Kyoto → Osaka & Dotonbori Street Food",
      summary: "30-min train to Osaka, Osaka Castle park, neon Dotonbori food crawl.",
      isTransitDay: true,
      activities: [
        { timeSlot: "18:30", title: "Dotonbori & Kuromon street food market crawl", category: "SIGHT", eurCost: 24 },
      ],
    },
    {
      dayNumber: 9,
      date: "2027-11-13",
      dayOfWeek: "Sat",
      stopSlug: "osaka",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Nara Deer Park Day Trip & Farewell Izakaya",
      summary: "Quick train to Todai-ji Great Buddha & Nara Park, farewell night in Namba.",
      activities: [
        { timeSlot: "10:00", title: "Nara Park & Todai-ji Temple", category: "SIGHT", eurCost: 14 },
      ],
    },
    {
      dayNumber: 10,
      date: "2027-11-14",
      dayOfWeek: "Sun",
      stopSlug: "osaka",
      countryCode: "JP",
      timezone: "Asia/Tokyo",
      title: "Nankai Rapi:t → Kansai Airport (KIX) → Fly Home",
      summary: "Morning train to KIX and flight home.",
      isTransitDay: true,
      activities: [
        { timeSlot: "08:30", title: "Nankai Express train to Kansai Airport", category: "TRANSIT", eurCost: 9 },
      ],
    },
  ],
  flights: [
    {
      scope: "INTERCONTINENTAL_OPTION",
      title: "Open-Jaw AMS → TYO (Nov 4) / KIX → AMS (Nov 14)",
      originIata: "AMS",
      destinationIata: "TYO / KIX",
      airline: "KLM / ANA / Finnair",
      targetDate: "2027-11-04",
      targetTimeWindow: "Nov 4 out → Nov 14 KIX return",
      timezone: "Asia/Tokyo",
      benchmarkPriceNote: "Modeled target €780–€900 w/ checked bag",
      targetBudgetEur: 850,
      baggageRule: "Compare Light (0 kg) vs Standard (23 kg)",
      bookingWindow: "4–6 months ahead",
      isRecommended: true,
      verificationStatus: "ESTIMATE_IN_DOC",
    },
  ],
  transitLegs: [
    {
      countryCode: "JP",
      mode: "TRAIN",
      title: "Tokaido Shinkansen (Odawara → Kyoto)",
      operator: "JR Central (SmartEX)",
      departureHub: "Odawara Station",
      arrivalHub: "Kyoto Station",
      targetDate: "2027-11-09",
      scheduleText: "Frequent Hikari/Kodama departures (~2h 05m)",
      timezone: "Asia/Tokyo",
      localCostText: "¥12,500 JPY",
      eurCost: 78,
      bookingLeadTime: "SmartEX 30 days ahead",
      bookingUrl: "https://smart-ex.jp/en/index.php",
      verificationStatus: "VERIFIED_IN_DOC",
    },
  ],
  todos: [
    {
      title: "Submit free Visit Japan Web QR (immigration & customs)",
      description: "Complete before landing Nov 5, 2027.",
      phase: "ON_THE_ROAD_T72H",
      dueDate: "2027-11-03",
      windowLabel: "Nov 2–5, 2027",
      priority: "CRITICAL",
      linkedUrl: "https://services.digital.go.jp/en/visit-japan-web/",
    },
  ],
  links: [
    {
      title: "Visit Japan Web — Official Digital Agency Portal",
      url: "https://services.digital.go.jp/en/visit-japan-web/",
      category: "VISAS_ARRIVAL_CARDS",
      countryCode: "JP",
      isOfficialGov: true,
      scamWarning: "Official .go.jp portal only — free entry registration.",
      whenToUse: "Submit 72h prior to arrival",
    },
    {
      title: "SmartEX — Official Tokaido Shinkansen Booking",
      url: "https://smart-ex.jp/en/index.php",
      category: "TRAINS_BUSES",
      countryCode: "JP",
      isOfficialGov: false,
      whenToUse: "Book Odawara → Kyoto Shinkansen 30d ahead",
    },
  ],
  risks: [
    {
      title: "Autumn Foliage Peak Crowd Surge in Kyoto",
      category: "HOLIDAY_CLOSURE",
      severity: "MEDIUM",
      countryCode: "JP",
      affectedDates: "Nov 9 – Nov 12, 2027",
      affectedStops: "Kyoto",
      verifiedRule: "Mid-November autumn foliage drives heavy mid-morning crowds at Fushimi Inari & Arashiyama.",
      builtInMitigation: "Start Fushimi Inari at 06:30 and Arashiyama at 07:30.",
      planBAction: "Pivot mid-day crowds to quieter northern temples (Daitoku-ji).",
      planBDeltaEur: 0,
      verificationStatus: "VERIFIED_IN_DOC",
    },
  ],
  budgetItems: [
    { pillar: "PRE_TRIP_FIXED", title: "Open-Jaw Flight AMS→TYO / KIX→AMS", localPriceText: "€850", plannedEur: 850 },
    { pillar: "INTRA_ASIA_TRANSPORT", title: "Shinkansen + Hakone Freepass + Airport Rail", localPriceText: "¥21,500 JPY", plannedEur: 135 },
    { pillar: "HEADLINE_ACTIVITIES", title: "Shibuya Sky, Temples & Onsen", localPriceText: "¥16,000 JPY", plannedEur: 100 },
    { pillar: "DAILY_LIVING_ATM", title: "9 Nights Hostels, Food & Metro (€95/n)", localPriceText: "€860", plannedEur: 860 },
  ],
  scenarioToggles: [
    { title: "8% FX & Emergency Reserve", description: "Buffer for JPY swings & upgrades", kind: "RESERVE", deltaEur: 150, isEnabled: true },
  ],
  notes: [
    {
      title: "Japan Cashless & IC Card Note",
      content: "Load Apple Wallet Suica/PASMO before landing; withdraw JPY at 7-Bank ATMs inside 7-Eleven.",
      tags: ["japan", "transit"],
      isPinned: true,
    },
  ],
};
