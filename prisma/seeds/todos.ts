import type { PrismaClient, TaskPriority, TaskPhase } from "@prisma/client";

/**
 * Seeds the Phase A / B / C booking timeline & T-72h checklist for the 100-night Andaman plan.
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
    // Phase A: Lock Before Leaving Europe
    { slug: "td-dutch-aanvullende", orderIndex: 1, title: "Decide on 2027 Dutch aanvullende zorgverzekering", description: "Only add if ≤€12/mo with 100% vaccine coverage (e.g. Interpolis ZonderMeer €8.82, VGZ Goed €11.70, Zilveren Kruis 1 Ster €12.25) or if adding Rabies (~€192). Otherwise €210 out-of-pocket is cheaper.", phase: "PRE_TRIP_URGENT", dueDate: "2026-12-31", windowLabel: "URGENT: By Dec 31, 2026", priority: "CRITICAL" },
    { slug: "td-alert-flight-6", orderIndex: 2, title: "Set Google Flights alert for Flight #6 (BKK → AMS/DUS, Oct 14)", description: "Target €600 direct/flexible (saves €200–€250 if 1-stop). Book Jul–mid-Aug 2027.", phase: "FLIGHT_LOCK", dueDate: "2026-12-31", windowLabel: "By Dec 31, 2026", priority: "HIGH", flightSlug: "ic-flight-6-bkk-ams" },
    { slug: "td-koh-phangan-hostel", orderIndex: 3, title: "Book Koh Phangan hostel (Jul 18–21, free cancellation)", description: "Full Moon Party Tue Jul 20 minimums sell out early.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-03-15", windowLabel: "Mar – Apr 2027", priority: "HIGH", stopSlug: "koh-phangan" },
    { slug: "td-singapore-pod", orderIndex: 4, title: "Book Singapore capsule pod (Jul 27–30, free cancellation)", description: "Midweek 3-night pod stay before early 08:00 Scoot TR248 flight Fri Jul 30.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-03-20", windowLabel: "Mar – Apr 2027", priority: "HIGH", stopSlug: "singapore" },
    { slug: "td-srt-south", orderIndex: 5, title: "Book SRT Overnight Sleeper Train South (Jul 10, T-90d)", description: "Opens Apr 11, 2027 at 08:30 Thai time: Nakhon Pathom → Surat Thani (~10h).", phase: "RAIL_RELEASE", dueDate: "2027-04-11", windowLabel: "Apr 11, 2027 (T-90d)", priority: "CRITICAL", linkedUrl: "https://dticket.railway.co.th/", stopSlug: "kanchanaburi" },
    { slug: "td-ggd-vaccines", orderIndex: 6, title: "Get GGD vaccinations (DTP, Hep A, Typhoid + booklet)", description: "GGD Hollands Noorden (~€210 out-of-pocket; optional +2x Rabies ~€192).", phase: "HEALTH_AND_INSURANCE", dueDate: "2027-05-10", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", linkedUrl: "https://www.ggdreisvaccinaties.nl/" },
    { slug: "td-insurance-180d", orderIndex: 7, title: "Buy 180-day continuous travel insurance w/ >3,000 m trekking", description: "Allianz Globetrotter / ANWB / Univé covering Mount Rinjani (3,726 m).", phase: "HEALTH_AND_INSURANCE", dueDate: "2027-05-15", windowLabel: "May – Early Jun 2027", priority: "CRITICAL" },
    { slug: "td-flight-2-kbv-sin", orderIndex: 8, title: "Book Flight #2 (Krabi KBV → SIN, Tue Jul 27 Scoot)", description: "Direct Scoot ~2h, 10 kg cabin FREE (~€40–€80, saves ~€100–€150 vs Koh Samui). Required Thailand 30-day exit proof.", phase: "FLIGHT_LOCK", dueDate: "2027-05-20", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", flightSlug: "reg-flight-2-kbv-sin" },
    { slug: "td-flight-3-sin-yia", orderIndex: 9, title: "Book Flight #3 (SIN → YIA, Fri Jul 30 Scoot TR248)", description: "08:00→09:30 with 10 kg cabin bag FREE.", phase: "FLIGHT_LOCK", dueDate: "2027-05-20", windowLabel: "May – Early Jun 2027", priority: "CRITICAL", flightSlug: "reg-flight-3-sin-yia" },
    { slug: "td-rinjani-3d2n", orderIndex: 10, title: "Book Mount Rinjani 3D2N (Aug 24–27) w/ licensed TNGR operator", description: "~€210–€300 incl. IDR 750k mandatory park fees.", phase: "INDONESIA_QUOTAS", dueDate: "2027-05-25", windowLabel: "May – Early Jun 2027", priority: "HIGH", linkedUrl: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/", stopSlug: "mount-rinjani" },
    { slug: "td-wanua-komodo", orderIndex: 11, title: "Book Wanua Adventure Komodo 4D3N (Sat Aug 28 sailing)", description: "Lombok Kayangan Port → Saleh Bay whale sharks → Komodo → Labuan Bajo.", phase: "INDONESIA_QUOTAS", dueDate: "2027-05-28", windowLabel: "May – Early Jun 2027", priority: "HIGH", linkedUrl: "https://wanuaadventure.com/", stopSlug: "komodo-liveaboard" },
    { slug: "td-bkk-first-nights", orderIndex: 12, title: "Book first 2–3 nights in Bangkok (Jul 6–9)", description: "Easy landing recovery after Flight #1.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-06-15", windowLabel: "Mid-Jun 2027", priority: "HIGH", stopSlug: "bangkok" },
    { slug: "td-kai-java-trains", orderIndex: 13, title: "Book Java KAI trains (H-45d on Traveloka/Tiket.com)", description: "Yogyakarta→Malang (Aug 2) & Sri Tanjung Probolinggo→Banyuwangi (Aug 4).", phase: "INDONESIA_QUOTAS", dueDate: "2027-06-18", windowLabel: "Mid-Jun 2027 (H-45d)", priority: "HIGH", stopSlug: "mount-bromo" },
    { slug: "td-tdac-1-esim", orderIndex: 14, title: "Submit free Thailand TDAC #1 & install Airalo Asialink eSIM", description: "TDAC opens 72h prior. Keep Dutch physical SIM active for banking SMS 2FA.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-03", windowLabel: "Jul 3–5, 2027 (T-72h)", priority: "CRITICAL", linkedUrl: "https://tdac.immigration.go.th/", stopSlug: "bangkok" },

    // Phase B: Book On the Road (2–8 Weeks Ahead)
    { slug: "td-borobudur-bromo", orderIndex: 15, title: "Book Borobudur structure climb (Jul 31) & Bromo e-ticket (Aug 3)", description: "Book 1–2w ahead on official ticketing portals.", phase: "INDONESIA_QUOTAS", dueDate: "2027-07-18", windowLabel: "Mid-Jul (1–2w ahead)", priority: "HIGH", linkedUrl: "https://ticket.injourneydestination.id/en/", stopSlug: "yogyakarta" },
    { slug: "td-sgac-t72h", orderIndex: 16, title: "Submit free Singapore SGAC (72h prior)", description: "Free official ICA portal before Tue Jul 27 arrival.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-24", windowLabel: "T-72h (Jul 24–27)", priority: "CRITICAL", linkedUrl: "https://www.ica.gov.sg/information-and-e-services/entry-and-departure/entering-singapore/sg-arrival-card-with-electronic-health-declaration", stopSlug: "singapore" },
    { slug: "td-id-evoa-levy", orderIndex: 17, title: "Apply Indonesia 30d e-VOA (IDR 500k), Love Bali Levy (IDR 150k) & All Indonesia Card", description: "Plan Bali extension (+IDR 500k) for your 34n / 35-day Indonesia stay (or 60d C1 Visit Visa).", phase: "ON_THE_ROAD_T72H", dueDate: "2027-07-27", windowLabel: "T-72h (Jul 27–30)", priority: "CRITICAL", linkedUrl: "https://evisa.imigrasi.go.id/", stopSlug: "yogyakarta" },
    { slug: "td-flight-4-6-lock", orderIndex: 18, title: "Lock Flight #6 (BKK→AMS, Thu Oct 14) & Flight #4 (LBJ→KUL/SIN→SAI, Thu Sep 2)", description: "Direct AirAsia AK311 day via KUL (or Scoot via SIN) after Labuan Bajo sea buffer.", phase: "FLIGHT_LOCK", dueDate: "2027-08-12", windowLabel: "Jul – Mid-Aug 2027", priority: "HIGH", flightSlug: "reg-flight-4-lbj-sai" },
    { slug: "td-flight-5-han-lpq", orderIndex: 19, title: "Lock Flight #5 (HAN → LPQ, Mon Sep 27)", description: "Book once Central Vietnam weather window is clear.", phase: "FLIGHT_LOCK", dueDate: "2027-09-03", windowLabel: "Late Aug – Early Sep", priority: "HIGH", flightSlug: "reg-flight-5-han-lpq" },
    { slug: "td-hang-en-check", orderIndex: 20, title: "Verify Hang En 2D1N dates (runs Dec to mid-Sep)", description: "Optional €330 splurge w/ Oxalis — check Sep 14–16 availability.", phase: "VERIFICATION_AUDIT", dueDate: "2027-08-30", windowLabel: "Before Phong Nha", priority: "MEDIUM", stopSlug: "phong-nha" },
    { slug: "td-da-lat-typhoon-check", orderIndex: 21, title: "Da Lat Weather Checkpoint: check Central VN typhoon radar", description: "If severe storms hit Hoi An/Hue Sep 11–16, fly DLI→HAN straight north!", phase: "VERIFICATION_AUDIT", dueDate: "2027-09-10", windowLabel: "Sep 9–11 (Da Lat)", priority: "CRITICAL", stopSlug: "da-lat" },
    { slug: "td-sept-bookings", orderIndex: 22, title: "Book Ha Giang 4D3N, ENP (3,500 THB), Pa Pae & SRT #10", description: "Book 2–3w ahead in early–mid September.", phase: "REGIONAL_AND_BEDS", dueDate: "2027-09-12", windowLabel: "Early Sep (2–3w ahead)", priority: "HIGH", linkedUrl: "https://www.elephantnaturepark.org/", stopSlug: "chiang-mai" },
    { slug: "td-tdac-2", orderIndex: 23, title: "Submit 2nd free Thailand TDAC (72h prior to land border)", description: "Crossing Friendship Bridge #4 into Chiang Rai (uses 1 of 2 allowed land entries/yr).", phase: "ON_THE_ROAD_T72H", dueDate: "2027-09-29", windowLabel: "Sep 29–Oct 2 (T-72h)", priority: "CRITICAL", linkedUrl: "https://tdac.immigration.go.th/", stopSlug: "chiang-rai" },

    // Phase C & Packing/Admin
    { slug: "td-slow-boat-pier", orderIndex: 24, title: "Buy Mekong Slow Boat ticket directly at LPQ pier (~07:30)", description: "~$20–$30 direct at pier; never overpay agencies.", phase: "ON_THE_ROAD_T72H", dueDate: "2027-10-01", windowLabel: "Fri Oct 1 (~07:30)", priority: "HIGH", stopSlug: "pakbeng-slow-boat" },
    { slug: "td-mdac-if-kl", orderIndex: 25, title: "Submit free Malaysia MDAC ONLY if transiting/overnighting KL", description: "Needed only if Flight #4 uses AirAsia AK311 via KUL landside.", phase: "VERIFICATION_AUDIT", dueDate: "2027-08-30", windowLabel: "T-72h if KL entry", priority: "LOW", linkedUrl: "https://imigresen-online.imi.gov.my/mdac/main" },
    { slug: "td-passport-irb-cards", orderIndex: 26, title: "Check passport (valid ≥6m past Oct 14, 2027) + IRB + 2 bank cards", description: "Bring Dutch passport + paper/cloud scan, Dutch driver's license + ANWB IRB, Visa debit (Trade Republic/Wise) + backup Mastercard (Revolut).", phase: "PACKING_AND_FINANCE", dueDate: "2027-06-01", windowLabel: "Pre-Trip Admin", priority: "CRITICAL" },
    { slug: "td-40l-liquids-check", orderIndex: 27, title: "Test-pack 40L clamshell (6.8–7.8 kg) & ≤100 ml liquids bag", description: "Wear trail runners + long pants on flight days. Every liquid/gel/cream in container marked ≤100 ml inside one clear 1L ziplock.", phase: "PACKING_AND_FINANCE", dueDate: "2027-07-01", windowLabel: "Week Before Departure", priority: "HIGH" },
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
        sourceDoc: "SEA-2027-Bible",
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
