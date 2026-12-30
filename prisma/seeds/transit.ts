import type { PrismaClient, TransitMode } from "@prisma/client";

/**
 * Seeds the non-flight overland/marine transit legs for the Final Adjusted 100-Night Solo Plan
 * (verified SRT #85, KA Malioboro Ekspres, 14:59 KA Sri Tanjung, Ban Don Slow Boat Pier, SRT #10).
 */
export async function seedTransit(prisma: PrismaClient, tripId: string): Promise<void> {
  const legs: Array<{
    slug: string;
    orderIndex: number;
    countryCode: string;
    mode: TransitMode;
    title: string;
    operator: string;
    departureHub: string;
    arrivalHub: string;
    targetDate: string;
    scheduleText: string;
    timezone: string;
    localCostText: string;
    eurCost: number;
    bookingLeadTime: string;
    bookingUrl?: string;
    criticalWarning?: string;
  }> = [
    { slug: "tr-bkk-kanchanaburi", orderIndex: 1, countryCode: "TH", mode: "BUS_MINIVAN", title: "Bus: Bangkok → Kanchanaburi", operator: "Local Bus", departureHub: "Sai Tai Mai Southern Terminal", arrivalHub: "Kanchanaburi", targetDate: "2027-07-09", scheduleText: "~2.5h", timezone: "Asia/Bangkok", localCostText: "In €625 overland bucket", eurCost: 0, bookingLeadTime: "Buy at terminal", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-srt-85-south", orderIndex: 2, countryCode: "TH", mode: "TRAIN", title: "SRT Sleeper Express #85 South", operator: "State Railway of Thailand", departureHub: "Nakhon Pathom Station", arrivalHub: "Surat Thani Phunphin Station", targetDate: "2027-07-10", scheduleText: "20:52 → 06:23 AM", timezone: "Asia/Bangkok", localCostText: "AC sleeper berth", eurCost: 0, bookingLeadTime: "T-30d (~Jun 10, 2027)", bookingUrl: "https://dticket.railway.co.th/", criticalWarning: "Bring MT100 puffer for cold AC berth & padlock for zippers." },
    { slug: "tr-surat-khao-sok", orderIndex: 3, countryCode: "TH", mode: "BUS_MINIVAN", title: "Minivan: Surat Thani Phunphin → Khao Sok", operator: "Regional Minivan", departureHub: "Surat Thani Phunphin", arrivalHub: "Khao Sok Village", targetDate: "2027-07-11", scheduleText: "~1.5h", timezone: "Asia/Bangkok", localCostText: "In €625 overland bucket", eurCost: 0, bookingLeadTime: "1–2d prior" },
    { slug: "tr-khao-sok-koh-tao", orderIndex: 4, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Minivan + Lomprayah Catamaran → Koh Tao", operator: "Lomprayah", departureHub: "Khao Sok / Donsak Pier", arrivalHub: "Mae Haad Pier, Koh Tao", targetDate: "2027-07-14", scheduleText: "~5–6h combined", timezone: "Asia/Bangkok", localCostText: "Joint ticket", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://www.lomprayah.com/" },
    { slug: "tr-tao-phangan", orderIndex: 5, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Lomprayah Catamaran: Koh Tao → Koh Phangan", operator: "Lomprayah", departureHub: "Mae Haad Pier", arrivalHub: "Thong Sala Pier", targetDate: "2027-07-18", scheduleText: "~1h direct", timezone: "Asia/Bangkok", localCostText: "Joint ticket", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://www.lomprayah.com/" },
    { slug: "tr-phangan-krabi", orderIndex: 6, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Ferry + Van: Koh Phangan → Krabi Mainland", operator: "Lomprayah / Joint Van", departureHub: "Thong Sala Pier", arrivalHub: "Ao Nang / Nong Thale, Krabi", targetDate: "2027-07-22", scheduleText: "Coast-to-coast transfer", timezone: "Asia/Bangkok", localCostText: "Joint ferry + van", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-aonang-railay", orderIndex: 7, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Longtail Boat: Ao Nang → Railay & Tonsai", operator: "Local Longtail Co-op", departureHub: "Ao Nang Nopparat Thara Pier", arrivalHub: "Railay / Tonsai Beach", targetDate: "2027-07-25", scheduleText: "15m boat-only crossing", timezone: "Asia/Bangkok", localCostText: "Fixed longtail fare", eurCost: 0, bookingLeadTime: "Walk-up" },
    { slug: "tr-railay-phiphi", orderIndex: 8, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Large Passenger Ferry: Railay → Phi Phi", operator: "Large Passenger Ferry", departureHub: "Railay", arrivalHub: "Tonsai Pier, Koh Phi Phi", targetDate: "2027-07-27", scheduleText: "~1.5–2h", timezone: "Asia/Bangkok", localCostText: "Passenger ferry", eurCost: 0, bookingLeadTime: "1–2d prior", criticalWarning: "Large passenger ferry (smoother than speedboats in July)." },
    { slug: "tr-phiphi-krabi-town", orderIndex: 9, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Afternoon Ferry: Phi Phi → Krabi Town Buffer", operator: "Passenger Ferry", departureHub: "Tonsai Pier", arrivalHub: "Krabi Town", targetDate: "2027-07-28", scheduleText: "Afternoon crossing + 20m KBV ride Jul 29", timezone: "Asia/Bangkok", localCostText: "Mainland flight buffer", eurCost: 0, bookingLeadTime: "1d prior", criticalWarning: "Replaces Ko Lanta so July seas cannot jeopardize Flight #2 TR685." },
    { slug: "tr-yia-train", orderIndex: 10, countryCode: "ID", mode: "TRAIN", title: "YIA Airport Train → Yogyakarta", operator: "KAI Bandara", departureHub: "YIA Airport", arrivalHub: "Yogyakarta Tugu Station", targetDate: "2027-08-01", scheduleText: "36m direct", timezone: "Asia/Jakarta", localCostText: "Airport rail", eurCost: 0, bookingLeadTime: "Walk-up" },
    { slug: "tr-malioboro-ekspres", orderIndex: 11, countryCode: "ID", mode: "TRAIN", title: "KA Malioboro Ekspres: Yogya → Malang + Driver → Pronojiwo", operator: "KAI + local driver", departureHub: "Yogyakarta Tugu", arrivalHub: "Tumpak Sewu / Pronojiwo", targetDate: "2027-08-04", scheduleText: "10:50 → 17:30 + 2h driver", timezone: "Asia/Jakarta", localCostText: "KAI AC + driver", eurCost: 0, bookingLeadTime: "H-45d (~Jun 20, 2027)" },
    { slug: "tr-tumpak-bromo", orderIndex: 12, countryCode: "ID", mode: "BUS_MINIVAN", title: "Mountain Van: Tumpak Sewu → Mount Bromo", operator: "Local Driver / Van", departureHub: "Pronojiwo", arrivalHub: "Cemoro Lawang", targetDate: "2027-08-05", scheduleText: "~3.5h", timezone: "Asia/Jakarta", localCostText: "Shared van", eurCost: 0, bookingLeadTime: "1–2d prior" },
    { slug: "tr-sri-tanjung-1459", orderIndex: 13, countryCode: "ID", mode: "TRAIN", title: "Van + KA Sri Tanjung: Bromo → Probolinggo → Banyuwangi", operator: "Van + KAI Sri Tanjung", departureHub: "Cemoro Lawang (leave ≤11:30)", arrivalHub: "Banyuwangi Kota", targetDate: "2027-08-06", scheduleText: "14:59 → 19:35 (UPDATED GAPEKA!)", timezone: "Asia/Jakarta", localCostText: "KAI economy AC", eurCost: 0, bookingLeadTime: "H-45d (~Jun 20, 2027)", criticalWarning: "UPDATED 14:59 departure (NOT 15:40!) — leave Cemoro Lawang by 11:30!" },
    { slug: "tr-ketapang-uluwatu", orderIndex: 14, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "ASDP Ferry + Shuttle: Ketapang → Gilimanuk → Uluwatu", operator: "ASDP Ferry + shuttle", departureHub: "Ketapang (East Java)", arrivalHub: "Uluwatu (Bukit Peninsula)", targetDate: "2027-08-08", scheduleText: "1h ferry (+1h WITA) + shuttle", timezone: "Asia/Makassar", localCostText: "Public ferry + shuttle", eurCost: 0, bookingLeadTime: "Pay Love Bali Levy IDR 150k first" },
    { slug: "tr-bali-overland", orderIndex: 15, countryCode: "ID", mode: "SHUTTLE", title: "Driver/Shuttle: Uluwatu → Ubud → East Bali → Padang Bai", operator: "Shared Driver / Grab", departureHub: "Uluwatu", arrivalHub: "Padang Bai Harbour", targetDate: "2027-08-10", scheduleText: "Aug 10–16 scenic legs", timezone: "Asia/Makassar", localCostText: "In €625 overland bucket", eurCost: 0, bookingLeadTime: "Same day", criticalWarning: "Arrive Ubud Tue Aug 10 (1d before Galungan Wed Aug 11!)." },
    { slug: "tr-padang-bai-penida", orderIndex: 16, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Bali Eka Jaya Fast Boat: Padang Bai → Nusa Penida", operator: "Bali Eka Jaya", departureHub: "Padang Bai Harbour", arrivalHub: "Banjar Nyuh Pier", targetDate: "2027-08-16", scheduleText: "Morning crossing", timezone: "Asia/Makassar", localCostText: "Fast boat", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx", criticalWarning: "Check BMKG Lombok Strait swell forecasts." },
    { slug: "tr-penida-gili-direct", orderIndex: 17, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "DIRECT Fast Ferry: Nusa Penida → Gili T / Gili Air", operator: "Bali Eka Jaya", departureHub: "Banjar Nyuh Pier", arrivalHub: "Gili Trawangan / Gili Air", targetDate: "2027-08-18", scheduleText: "~2.5h direct (zero Bali backtrack)", timezone: "Asia/Makassar", localCostText: "Direct ferry", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx" },
    { slug: "tr-gili-rinjani", orderIndex: 18, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Boat + Transfer: Gili → Bangsal → Senaru/Sembalun", operator: "Boat + TNGR operator", departureHub: "Gili Islands", arrivalHub: "Senaru / Sembalun", targetDate: "2027-08-20", scheduleText: "20m boat + operator pickup", timezone: "Asia/Makassar", localCostText: "Included in Rinjani package", eurCost: 0, bookingLeadTime: "May – Early Jun 2027", bookingUrl: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/" },
    { slug: "tr-rinjani-senggigi", orderIndex: 19, countryCode: "ID", mode: "SHUTTLE", title: "Transfer: Rinjani → Senggigi Recovery", operator: "Trek operator", departureHub: "Senaru / Sembalun", arrivalHub: "Senggigi (North Lombok)", targetDate: "2027-08-23", scheduleText: "Saves ~5h vs Kuta Lombok!", timezone: "Asia/Makassar", localCostText: "Inside Wanua free pickup zone", eurCost: 0, bookingLeadTime: "Included w/ trek" },
    { slug: "tr-wanua-komodo", orderIndex: 20, countryCode: "ID", mode: "LIVEABOARD", title: "Wanua 4D3N Liveaboard: Kayangan Port → Labuan Bajo", operator: "Wanua Adventure", departureHub: "Kayangan Port (East Lombok)", arrivalHub: "Labuan Bajo Harbour", targetDate: "2027-08-24", scheduleText: "Tue Aug 24 – Fri Aug 27", timezone: "Asia/Makassar", localCostText: "IDR 3.5M deck / 4.0M cabin (~€225)", eurCost: 0, bookingLeadTime: "May – Early Jun 2027", bookingUrl: "https://wanuaadventure.com/", criticalWarning: "Confirm SiOra park registration; 1,000/day quota & Jan 2026 night-sailing ban." },
    { slug: "tr-siem-reap-pp-hcmc", orderIndex: 21, countryCode: "KH", mode: "BUS_MINIVAN", title: "Giant Ibis Buses: Siem Reap → Phnom Penh → HCMC", operator: "Giant Ibis", departureHub: "Siem Reap", arrivalHub: "Ho Chi Minh City", targetDate: "2027-09-02", scheduleText: "Sep 2 (6h) & Sep 4 (6–7h via Bavet/Moc Bai)", timezone: "Asia/Phnom_Penh", localCostText: "Cross-border bus", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-hcmc-dalat-hoian", orderIndex: 22, countryCode: "VN", mode: "BUS_MINIVAN", title: "Van + Overnight VIP Cabin Bus: HCMC → Da Lat → Hoi An", operator: "Van / VIP Cabin Bus", departureHub: "Ho Chi Minh City", arrivalHub: "Hoi An", targetDate: "2027-09-06", scheduleText: "6.5h van + 12h VIP sleeper", timezone: "Asia/Ho_Chi_Minh", localCostText: "Or fly DLI→HAN if typhoon", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://12go.asia/en", criticalWarning: "Da Lat Weather Checkpoint: skip bus & fly DLI→HAN if severe typhoons hit Hoi An." },
    { slug: "tr-hoian-phong-nha-ninh-binh", orderIndex: 23, countryCode: "VN", mode: "BUS_MINIVAN", title: "Buses & Sleeper: Hoi An → Phong Nha → Ninh Binh", operator: "Regional / Sleeper Bus", departureHub: "Hoi An", arrivalHub: "Ninh Binh", targetDate: "2027-09-11", scheduleText: "Sep 11 Phong Nha + Sun night sleeper (~8–9h)", timezone: "Asia/Ho_Chi_Minh", localCostText: "Overnight bus", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ninh-binh-catba-hanoi", orderIndex: 24, countryCode: "VN", mode: "FERRY_CATAMARAN", title: "Bus + Ferry: Ninh Binh → Cat Ba → Hanoi", operator: "Joint Bus + Ferry", departureHub: "Ninh Binh", arrivalHub: "Hanoi Old Quarter", targetDate: "2027-09-16", scheduleText: "4.5h to Cat Ba & 3.5h to Hanoi", timezone: "Asia/Ho_Chi_Minh", localCostText: "Combined transfer", eurCost: 0, bookingLeadTime: "1–3d prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ha-giang-vip-loop", orderIndex: 25, countryCode: "VN", mode: "BUS_MINIVAN", title: "VIP Sleeper + 4D3N Ha Giang Easy Rider → Noi Bai", operator: "VIP Bus + Easy Rider", departureHub: "Hanoi", arrivalHub: "Noi Bai Airport (HAN) Buffer", targetDate: "2027-09-20", scheduleText: "Mon sleeper + Tue–Fri loop (arr. ~21:30–23:00 Fri)", timezone: "Asia/Ho_Chi_Minh", localCostText: "Drops near HAN airport", eurCost: 0, bookingLeadTime: "On the road (2–6w ahead)" },
    { slug: "tr-lpq-nong-khiaw", orderIndex: 26, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "Van + 10:30 AM Boat: LPQ ↔ Nong Khiaw / Muang Ngoi", operator: "Minivan + Nam Ou boat", departureHub: "LPQ Northern Terminal", arrivalHub: "Muang Ngoi", targetDate: "2027-09-27", scheduleText: "4–5h van + 10:30 AM boat (2n)", timezone: "Asia/Vientiane", localCostText: "Bring LAK cash", eurCost: 0, bookingLeadTime: "1d prior" },
    { slug: "tr-mekong-slow-boat", orderIndex: 27, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "2-Day Upstream Mekong Slow Boat → Huay Xai / Chiang Khong", operator: "Public Slow Boat", departureHub: "Ban Don Slow Boat Pier (6.1 km NE)", arrivalHub: "Huay Xai → Bridge #4", targetDate: "2027-09-30", scheduleText: "07:30 tuk-tuk; 8–10h Day 1; docks 16:30–18:30 Day 2", timezone: "Asia/Vientiane", localCostText: "~400,000 LAK total", eurCost: 0, bookingLeadTime: "Buy at Ban Don Pier", criticalWarning: "Docks after last Chiang Rai buses — 1n buffer in Huay Xai/Chiang Khong!" },
    { slug: "tr-chiang-khong-rai-pai", orderIndex: 28, countryCode: "TH", mode: "BUS_MINIVAN", title: "Bus + Shared Van: Chiang Khong → Chiang Rai → Pai", operator: "Bus / Shared Van", departureHub: "Chiang Khong", arrivalHub: "Pai / Pa Pae (Hwy 1095)", targetDate: "2027-10-02", scheduleText: "Morning bus + ~7–8h shared van via Chiang Mai", timezone: "Asia/Bangkok", localCostText: "In €625 overland bucket", eurCost: 0, bookingLeadTime: "1d prior" },
    { slug: "tr-srt-10-south", orderIndex: 29, countryCode: "TH", mode: "TRAIN", title: "SRT Sleeper #10: Chiang Mai → Ayutthaya → Bangkok", operator: "State Railway of Thailand", departureHub: "Chiang Mai Station", arrivalHub: "Ayutthaya (05:23–05:47) → BKK", targetDate: "2027-10-11", scheduleText: "18:20 → 05:23–05:47 AM + 1h local train", timezone: "Asia/Bangkok", localCostText: "24/7 left-luggage at station", eurCost: 0, bookingLeadTime: "T-90d (~Jul 13, 2027)", bookingUrl: "https://dticket.railway.co.th/", criticalWarning: "Skip Ayutthaya if October Chao Phraya flood alerts are active!" },
  ];

  for (const leg of legs) {
    await prisma.transitLeg.upsert({
      where: { slug: leg.slug },
      create: {
        tripId,
        slug: leg.slug,
        orderIndex: leg.orderIndex,
        countryCode: leg.countryCode,
        mode: leg.mode,
        title: leg.title,
        operator: leg.operator,
        departureHub: leg.departureHub,
        arrivalHub: leg.arrivalHub,
        targetDate: leg.targetDate,
        scheduleText: leg.scheduleText,
        timezone: leg.timezone,
        localCostText: leg.localCostText,
        eurCost: leg.eurCost,
        bookingLeadTime: leg.bookingLeadTime,
        bookingUrl: leg.bookingUrl ?? null,
        criticalWarning: leg.criticalWarning ?? null,
        verificationStatus: "VERIFIED_IN_DOC",
        sourceDoc: "SEA-2027-Final-Adjusted",
      },
      update: {
        orderIndex: leg.orderIndex,
        countryCode: leg.countryCode,
        mode: leg.mode,
        title: leg.title,
        operator: leg.operator,
        departureHub: leg.departureHub,
        arrivalHub: leg.arrivalHub,
        targetDate: leg.targetDate,
        scheduleText: leg.scheduleText,
        timezone: leg.timezone,
        localCostText: leg.localCostText,
        eurCost: leg.eurCost,
        bookingLeadTime: leg.bookingLeadTime,
        bookingUrl: leg.bookingUrl ?? null,
        criticalWarning: leg.criticalWarning ?? null,
      },
    });
  }
}
