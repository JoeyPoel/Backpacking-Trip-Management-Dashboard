import type { PrismaClient, TaskPriority, TaskPhase } from "@prisma/client";

/**
 * Seeds the exact booking windows & T-72h border checklist from the Final Adjusted 100N Solo Plan.
 */
export async function seedTodos(
  prisma: PrismaClient,
  tripId: string,
  stopIds: Record<string, string>,
  flightIds: Record<string, string>,
): Promise<void> {
  const todos: Array<{
    slug: string;
    orderIndex: number;
    title: string;
    description: string;
    phase: TaskPhase;
    dueDate: string | null;
    windowLabel: string;
    priority: TaskPriority;
    linkedUrl?: string;
    stopSlug?: string;
    flightSlug?: string;
  }> = [
    // Mar – Apr 2027
    { slug: "td-koh-phangan-hostel", orderIndex: 1, title: "Book Koh Phangan Full Moon hostel (Jul 18–22, free cancel)", description: "Shifted Full Moon Party Tue Jul 20 minimums sell out early; includes recovery day Wed Jul 21.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-03-15", windowLabel: "Mar – Apr 2027", priority: "HIGH", stopSlug: "koh-phangan" },
    { slug: "td-singapore-pods", orderIndex: 2, title: "Book Singapore capsule pods (Jul 29–Aug 1 & Aug 29–30)", description: "3n main stay + 1n overnight transit pod between Scoot TR291 and SQ164.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-03-20", windowLabel: "Mar – Apr 2027", priority: "HIGH", stopSlug: "singapore" },
    { slug: "td-srt-10-south", orderIndex: 3, title: "Book SRT Sleeper Train #10 South (Oct 11, T-90d ~Jul 13)", description: "Special Express #10 opens T-90d: Chiang Mai 18:20 → Ayutthaya 05:23–05:47 AM.", phase: "RAIL_RELEASE", dueDate: "2027-07-13", windowLabel: "T-90d (~Jul 13, 2027)", priority: "HIGH", linkedUrl: "https://dticket.railway.co.th/", stopSlug: "srt-10-ayutthaya" },

    // May – Early Jun 2027
    { slug: "td-ggd-vaccines", orderIndex: 4, title: "Get Reisprik Hoorn shots (DTP, Hep A, Typhoid + opt. 2× Rabies)", description: "Contracted Reisprik Hoorn out-of-pocket (€198 standard / €392 w/ 2× Rabies spaced ≥7d apart). Skipping Dutch aanvullende switch!", phase: "HEALTH_AND_INSURANCE", dueDate: "2027-05-10", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", linkedUrl: "https://www.ggdreisvaccinaties.nl/" },
    { slug: "td-insurance-180d", orderIndex: 5, title: "Buy Allianz Direct 185d Comfort + Risicosporten (€185)", description: "Continuous coverage incl. Mount Rinjani (3,726 m) trekking. Note: Muay Thai sparring is excluded.", phase: "HEALTH_AND_INSURANCE", dueDate: "2027-05-15", windowLabel: "May – Early Jun 2027", priority: "CRITICAL" },
    { slug: "td-rabo-comfort", orderIndex: 6, title: "Upgrade Rabobank → Rabo Comfort for 4 months (+€13.40)", description: "€0 fixed ATM fee (+1.4% FX) paired with Revolut Standard free caps (€1,000/mo FX, €200/mo ATM).", phase: "PACKING_AND_FINANCE", dueDate: "2027-05-20", windowLabel: "May – Early Jun 2027", priority: "HIGH" },
    { slug: "td-flight-2-kbv-sin", orderIndex: 7, title: "Book Flight #2 (Scoot TR685 KBV→SIN, Thu Jul 29 17:25)", description: "10 kg cabin FREE (~€65). Serves as mandatory Thailand 30d exit proof!", phase: "FLIGHT_LOCK", dueDate: "2027-05-22", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", flightSlug: "reg-flight-2-kbv-sin" },
    { slug: "td-flight-3-sin-yia", orderIndex: 8, title: "Book Flight #3 (Scoot TR248 SIN→YIA, Sun Aug 1 08:00)", description: "10 kg cabin FREE (~€110). Arrives 09:30 Indonesia Day 1.", phase: "FLIGHT_LOCK", dueDate: "2027-05-22", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", flightSlug: "reg-flight-3-sin-yia" },
    { slug: "td-rinjani-3d2n", orderIndex: 9, title: "Book Mount Rinjani 3D2N (Aug 20–23) w/ prior-hike proof", description: "Shared group (~€245): eRinjani permit, prior mountain-hiking proof, mandatory partner trekking insurance & Fri Aug 20 ≤1d medical check.", phase: "INDONESIA_QUOTAS", dueDate: "2027-05-25", windowLabel: "May – Early Jun 2027", priority: "HIGH", linkedUrl: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/", stopSlug: "mount-rinjani" },
    { slug: "td-wanua-komodo", orderIndex: 10, title: "Book Wanua Adventure Komodo 4D3N (Tue Aug 24 sailing)", description: "IDR 3.5M deck / IDR 4.0M cabin (~€225); confirm SiOra park registration (1,000/day quota).", phase: "INDONESIA_QUOTAS", dueDate: "2027-05-28", windowLabel: "May – Early Jun 2027", priority: "HIGH", linkedUrl: "https://wanuaadventure.com/", stopSlug: "komodo-liveaboard" },

    // Jun 10 – Jun 25, 2027
    { slug: "td-srt-85-south", orderIndex: 11, title: "Book SRT Express #85 South right at T-30d (Jun 10, 2027)", description: "Sat Jul 10: Nakhon Pathom 20:52 → Surat Thani Phunphin 06:23 AM.", phase: "RAIL_RELEASE", dueDate: "2027-06-10", windowLabel: "Jun 10, 2027 (T-30d)", priority: "CRITICAL", linkedUrl: "https://dticket.railway.co.th/", stopSlug: "kanchanaburi" },
    { slug: "td-bkk-first-nights", orderIndex: 12, title: "Book first 3 nights in Bangkok (Jul 6–9)", description: "Easy landing recovery after Flight #1.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-06-15", windowLabel: "Jun 10–25, 2027", priority: "HIGH", stopSlug: "bangkok" },
    { slug: "td-kai-java-trains", orderIndex: 13, title: "Book Java KAI trains at H-45d (~Jun 20, 2027)", description: "KA Malioboro Ekspres Aug 4 (10:50→17:30) & UPDATED 14:59 KA Sri Tanjung Aug 6 (NOT 15:40!).", phase: "INDONESIA_QUOTAS", dueDate: "2027-06-20", windowLabel: "H-45d (~Jun 20, 2027)", priority: "CRITICAL", stopSlug: "mount-bromo" },
    { slug: "td-powerbank-cash", orderIndex: 14, title: "Buy BlueBuilt 20,000 mAh 45W (314 g) & pull €700 crisp EUR cash", description: "Crisp factory Wh label required under SIA/Scoot Jan 1, 2027 >100 Wh ban. €500 SuperRich BKK + €200 KH/LA VOA.", phase: "PACKING_AND_FINANCE", dueDate: "2027-06-25", windowLabel: "Jun 10–25, 2027", priority: "HIGH" },

    // Jul 3–5, 2027 (T-72h)
    { slug: "td-tdac-1-esim", orderIndex: 15, title: "Submit free Thailand TDAC #1 & install Airalo Asia eSIM (€85)", description: "TDAC opens ≤72h prior. Keep Dutch physical SIM active for banking SMS 2FA.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-03", windowLabel: "Jul 3–5, 2027 (T-72h)", priority: "CRITICAL", linkedUrl: "https://tdac.immigration.go.th/", stopSlug: "bangkok" },

    // On the Road (2–6 Weeks Ahead & T-72h Border Forms)
    { slug: "td-borobudur-bromo", orderIndex: 16, title: "Pre-book Borobudur (455k), Bromo (255k) & Ijen (150k + doctor cert ≤3d)", description: "No gate tickets at Bromo (bromotenggersemeru.id)! Ijen requires doctor health cert ≤3d old + gas mask.", phase: "INDONESIA_QUOTAS", dueDate: "2027-07-20", windowLabel: "2–4w Ahead", priority: "HIGH", linkedUrl: "https://bromotenggersemeru.id/", stopSlug: "mount-bromo" },
    { slug: "td-sgac-1", orderIndex: 17, title: "Submit free SGAC #1 (≤3d before Jul 29)", description: "1st of 2 Singapore Arrival Cards (before Jul 29 stay).", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-26", windowLabel: "T-72h (Jul 26–29)", priority: "CRITICAL", linkedUrl: "https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/sg-arrival-card-with-electronic-health-declaration", stopSlug: "singapore" },
    { slug: "td-id-evoa-levy", orderIndex: 18, title: "Apply 30d Indonesia e-VOA (IDR 500k), Love Bali Levy (IDR 150k) & All Indonesia Card", description: "29 calendar days (Aug 1–29) — ZERO Bali biometric extension required!", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-29", windowLabel: "T-72h (Jul 29–Aug 1)", priority: "CRITICAL", linkedUrl: "https://evisa.imigrasi.go.id/", stopSlug: "yogyakarta" },
    { slug: "td-flight-4-5-6", orderIndex: 19, title: "Lock Flight #4A/B (TR291 + SQ164), #5 (VN931) & #6 (1-stop BKK→AMS)", description: "Book 2–6 weeks ahead on the road.", phase: "FLIGHT_LOCK", dueDate: "2027-08-10", windowLabel: "On the Road (2–6w ahead)", priority: "HIGH", flightSlug: "reg-flight-4a-lbj-sin" },
    { slug: "td-sgac-2", orderIndex: 20, title: "Submit free SGAC #2 (≤3d before Aug 29 transit)", description: "2nd Singapore Arrival Card for overnight transit before SQ164.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-08-26", windowLabel: "T-72h (Aug 26–29)", priority: "CRITICAL", linkedUrl: "https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/sg-arrival-card-with-electronic-health-declaration", stopSlug: "singapore-transit" },
    { slug: "td-kh-evisa-earrival", orderIndex: 21, title: "Apply Cambodia $30 stickerless e-Visa & free e-Arrival (≤7d prior)", description: "Official portals evisa.gov.kh & arrival.gov.kh.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-08-23", windowLabel: "≤7d before Aug 30", priority: "CRITICAL", linkedUrl: "https://www.evisa.gov.kh/", stopSlug: "siem-reap" },
    { slug: "td-da-lat-typhoon-check", orderIndex: 22, title: "Da Lat Weather Checkpoint: check Central VN storm radar", description: "If severe typhoons hit Hoi An, fly DLI→HAN straight north!", phase: "VERIFICATION_AUDIT", dueDate: "2027-09-07", windowLabel: "Sep 6–8 (Da Lat)", priority: "CRITICAL", stopSlug: "da-lat" },
    { slug: "td-hagiang-enp", orderIndex: 23, title: "Book Ha Giang Loop 4D3N Easy Rider & Elephant Nature Park", description: "Book 2–4 weeks ahead.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-09-05", windowLabel: "On the Road (2–4w ahead)", priority: "HIGH", linkedUrl: "https://www.elephantnaturepark.org/", stopSlug: "ha-giang-loop" },
    { slug: "td-laos-ldif-1", orderIndex: 24, title: "Submit Laos LDIF Arrival QR (≤3d before Sep 25)", description: "Mandatory free form at immigration.gov.la (1st of 2 submissions!). Prep $40 crisp USD VOA.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-09-22", windowLabel: "T-72h (Sep 22–25)", priority: "CRITICAL", linkedUrl: "https://immigration.gov.la/", stopSlug: "luang-prabang-1" },
    { slug: "td-laos-ldif-2-tdac-2", orderIndex: 25, title: "Submit Laos LDIF Departure QR + Thailand TDAC #2 (≤72h)", description: "Before crossing Fourth Friendship Bridge #4 into Chiang Khong (1 of 2 annual land entries).", phase: "ON_THE_ROAD_T72H", dueDate: "2027-09-29", windowLabel: "T-72h (Sep 29–Oct 1)", priority: "CRITICAL", linkedUrl: "https://tdac.immigration.go.th/", stopSlug: "huay-xai-buffer" },
    { slug: "td-passport-irb-40l", orderIndex: 26, title: "Check passport (≥6m past Oct 14), ANWB IRB 1968 & test-pack 40L", description: "Dry worn-weight ~6.7–6.9 kg; ≤100 ml liquids bag; crisp Wh label on BlueBuilt power bank.", phase: "PACKING_AND_FINANCE", dueDate: "2027-06-28", windowLabel: "Week Before Departure", priority: "CRITICAL" },
  ];

  for (const t of todos) {
    await prisma.todoTask.upsert({
      where: { slug: t.slug },
      create: {
        tripId,
        slug: t.slug,
        orderIndex: t.orderIndex,
        title: t.title,
        description: t.description,
        phase: t.phase,
        dueDate: t.dueDate,
        windowLabel: t.windowLabel,
        priority: t.priority,
        linkedUrl: t.linkedUrl ?? null,
        stopId: t.stopSlug ? (stopIds[t.stopSlug] ?? null) : null,
        flightId: t.flightSlug ? (flightIds[t.flightSlug] ?? null) : null,
        verificationStatus: "VERIFIED_IN_DOC",
        sourceDoc: "SEA-2027-Final-Adjusted",
      },
      update: {
        orderIndex: t.orderIndex,
        title: t.title,
        description: t.description,
        phase: t.phase,
        dueDate: t.dueDate,
        windowLabel: t.windowLabel,
        priority: t.priority,
        linkedUrl: t.linkedUrl ?? null,
        stopId: t.stopSlug ? (stopIds[t.stopSlug] ?? null) : null,
        flightId: t.flightSlug ? (flightIds[t.flightSlug] ?? null) : null,
      },
    });
  }
}
