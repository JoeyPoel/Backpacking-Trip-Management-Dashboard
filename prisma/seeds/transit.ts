import type { PrismaClient, TransitMode } from "@prisma/client";

/**
 * Seeds the 32 non-flight overland/marine transit legs derived strictly from
 * KML Folder 02 & the 100-Night Gulf + Andaman SEA 2027 Master Trip Plan.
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
    { slug: "tr-bkk-kanchanaburi", orderIndex: 1, countryCode: "TH", mode: "BUS_MINIVAN", title: "Bus/Van: Bangkok → Kanchanaburi", operator: "Local Bus / Van", departureHub: "Sai Tai Mai Southern Terminal", arrivalHub: "Kanchanaburi", targetDate: "2027-07-09", scheduleText: "~2.5h (every 30m)", timezone: "Asia/Bangkok", localCostText: "In daily living budget", eurCost: 0, bookingLeadTime: "Buy at terminal", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-kanch-nakhon-pathom", orderIndex: 2, countryCode: "TH", mode: "BUS_MINIVAN", title: "Transfer: Kanchanaburi → Nakhon Pathom Station", operator: "Bus / Taxi", departureHub: "Kanchanaburi", arrivalHub: "Nakhon Pathom Station", targetDate: "2027-07-10", scheduleText: "~1h evening", timezone: "Asia/Bangkok", localCostText: "In daily living budget", eurCost: 0, bookingLeadTime: "Same day" },
    { slug: "tr-srt-south-sleeper", orderIndex: 3, countryCode: "TH", mode: "TRAIN", title: "SRT Overnight Sleeper Train South", operator: "State Railway of Thailand", departureHub: "Nakhon Pathom Station", arrivalHub: "Surat Thani Station", targetDate: "2027-07-10", scheduleText: "~10h overnight", timezone: "Asia/Bangkok", localCostText: "2nd class AC sleeper", eurCost: 0, bookingLeadTime: "Apr 11, 2027 (T-90d, 08:30 Thai time)", bookingUrl: "https://dticket.railway.co.th/", criticalWarning: "Bring packable puffer for cold AC berth & padlock for zippers." },
    { slug: "tr-surat-khao-sok", orderIndex: 4, countryCode: "TH", mode: "BUS_MINIVAN", title: "Minivan: Surat Thani → Khao Sok", operator: "Regional Minivan", departureHub: "Surat Thani Train Station", arrivalHub: "Khao Sok Village", targetDate: "2027-07-11", scheduleText: "~1.5h", timezone: "Asia/Bangkok", localCostText: "In daily living budget", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-khao-sok-koh-tao", orderIndex: 5, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Minivan + Lomprayah Catamaran → Koh Tao", operator: "Lomprayah", departureHub: "Khao Sok / Donsak Pier", arrivalHub: "Mae Haad Pier, Koh Tao", targetDate: "2027-07-14", scheduleText: "~5–6h total", timezone: "Asia/Bangkok", localCostText: "Joint ticket", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.lomprayah.com/" },
    { slug: "tr-tao-phangan", orderIndex: 6, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Lomprayah Catamaran: Koh Tao → Koh Phangan", operator: "Lomprayah", departureHub: "Mae Haad Pier", arrivalHub: "Thong Sala Pier", targetDate: "2027-07-18", scheduleText: "~1h direct", timezone: "Asia/Bangkok", localCostText: "Joint ferry ticket", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.lomprayah.com/" },
    { slug: "tr-phangan-phang-nga", orderIndex: 7, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Ferry + Bus: Koh Phangan → Donsak → Phang Nga Bay", operator: "Lomprayah / Joint Coach", departureHub: "Thong Sala Pier", arrivalHub: "Phang Nga Bay / Khao Lak", targetDate: "2027-07-21", scheduleText: "~5–6h coast-to-coast", timezone: "Asia/Bangkok", localCostText: "Joint ferry + bus", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-phang-nga-krabi", orderIndex: 8, countryCode: "TH", mode: "BUS_MINIVAN", title: "Van: Phang Nga Bay → Ao Luk → Krabi Mainland", operator: "Regional Van / Driver", departureHub: "Phang Nga Bay", arrivalHub: "Ao Nang / Nong Thale, Krabi", targetDate: "2027-07-22", scheduleText: "~2h (w/ Ao Luk / Bor Thor stop)", timezone: "Asia/Bangkok", localCostText: "In daily living budget", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-aonang-railay", orderIndex: 9, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Longtail Boat: Ao Nang / Ao Nam Mao → Tonsai & Railay", operator: "Local Longtail Co-op", departureHub: "Ao Nang / Ao Nam Mao Pier", arrivalHub: "Tonsai / Railay West", targetDate: "2027-07-24", scheduleText: "15m boat-only crossing", timezone: "Asia/Bangkok", localCostText: "Fixed longtail fare", eurCost: 0, bookingLeadTime: "Walk-up at pier" },
    { slug: "tr-railay-phiphi", orderIndex: 10, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Large Passenger Ferry: Railay → Phi Phi Islands", operator: "Large Passenger Ferry", departureHub: "Railay East / West", arrivalHub: "Tonsai Pier, Koh Phi Phi", targetDate: "2027-07-25", scheduleText: "1.5–2h ferry", timezone: "Asia/Bangkok", localCostText: "Passenger ferry ticket", eurCost: 0, bookingLeadTime: "1–2 days prior", criticalWarning: "Use large passenger ferry (smoother than speedboats in July swell)." },
    { slug: "tr-phiphi-lanta", orderIndex: 11, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Ferry: Phi Phi Islands → Ko Lanta", operator: "Passenger Ferry", departureHub: "Tonsai Pier", arrivalHub: "Saladan Pier, Ko Lanta", targetDate: "2027-07-26", scheduleText: "~1h crossing", timezone: "Asia/Bangkok", localCostText: "Ferry ticket", eurCost: 0, bookingLeadTime: "1 day prior" },
    { slug: "tr-lanta-kbv", orderIndex: 12, countryCode: "TH", mode: "SHUTTLE", title: "Sheltered Car-Ferry + Minivan: Ko Lanta → Krabi Airport (KBV)", operator: "Minivan + Car Ferry", departureHub: "Ko Lanta", arrivalHub: "Krabi Int'l Airport (KBV)", targetDate: "2027-07-27", scheduleText: "2–2.5h sheltered crossing", timezone: "Asia/Bangkok", localCostText: "Joint airport transfer", eurCost: 0, bookingLeadTime: "1–2 days prior", criticalWarning: "Reliable sheltered route connecting directly to Flight #2 (KBV→SIN)." },
    { slug: "tr-yia-train", orderIndex: 13, countryCode: "ID", mode: "TRAIN", title: "YIA Airport Train → Yogyakarta Tugu", operator: "KAI Bandara", departureHub: "Yogyakarta Int'l Airport (YIA)", arrivalHub: "Yogyakarta Tugu Station", targetDate: "2027-07-30", scheduleText: "36m direct", timezone: "Asia/Jakarta", localCostText: "Airport rail", eurCost: 0, bookingLeadTime: "Walk-up" },
    { slug: "tr-yogya-malang-tumpak", orderIndex: 14, countryCode: "ID", mode: "TRAIN", title: "KAI Train + Driver: Yogyakarta → Malang → Tumpak Sewu", operator: "KAI Indonesia + local driver", departureHub: "Yogyakarta Tugu", arrivalHub: "Tumpak Sewu / Pronojiwo", targetDate: "2027-08-02", scheduleText: "~6h train + 2h driver", timezone: "Asia/Jakarta", localCostText: "KAI train + shared driver", eurCost: 0, bookingLeadTime: "H-45d (~Jun 18, Traveloka/Tiket.com)" },
    { slug: "tr-tumpak-bromo", orderIndex: 15, countryCode: "ID", mode: "BUS_MINIVAN", title: "Mountain Van: Tumpak Sewu → Mount Bromo", operator: "Local Driver / Van", departureHub: "Tumpak Sewu", arrivalHub: "Cemoro Lawang (Bromo)", targetDate: "2027-08-03", scheduleText: "~3.5–4h", timezone: "Asia/Jakarta", localCostText: "Shared van", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-bromo-banyuwangi", orderIndex: 16, countryCode: "ID", mode: "TRAIN", title: "Van + KAI Sri Tanjung: Bromo → Probolinggo → Banyuwangi", operator: "Van + KAI Sri Tanjung", departureHub: "Cemoro Lawang / Probolinggo", arrivalHub: "Banyuwangi Kota", targetDate: "2027-08-04", scheduleText: "1.5h van + 15:40→19:34 train", timezone: "Asia/Jakarta", localCostText: "KAI economy AC", eurCost: 0, bookingLeadTime: "H-45d (~Jun 20)" },
    { slug: "tr-ketapang-gilimanuk", orderIndex: 17, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "ASDP Ferry + Shuttle: Ketapang → Gilimanuk → Canggu", operator: "ASDP Ferry + shuttle", departureHub: "Ketapang (East Java)", arrivalHub: "Canggu (South Bali)", targetDate: "2027-08-06", scheduleText: "1h ferry (+1h WITA jump) + 4h shuttle", timezone: "Asia/Makassar", localCostText: "Public ferry + shuttle", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-bali-overland", orderIndex: 18, countryCode: "ID", mode: "SHUTTLE", title: "Grab/Driver: Canggu → Ubud → Sidemen → Amed → Padang Bai", operator: "Grab / Shared Driver", departureHub: "Canggu", arrivalHub: "Padang Bai Harbour", targetDate: "2027-08-10", scheduleText: "Aug 10–19 (~1.5h legs)", timezone: "Asia/Makassar", localCostText: "Easy 1.5h scenic drives", eurCost: 0, bookingLeadTime: "Same day", criticalWarning: "Grab/Gojek pickups blocked on Bukit Peninsula — use shared driver." },
    { slug: "tr-padang-bai-penida", orderIndex: 19, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Fast Boat: Padang Bai → Nusa Penida", operator: "Bali Eka Jaya", departureHub: "Padang Bai Harbour", arrivalHub: "Banjar Nyuh Pier", targetDate: "2027-08-19", scheduleText: "~40m", timezone: "Asia/Makassar", localCostText: "Fast boat ticket", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx" },
    { slug: "tr-penida-gili-direct", orderIndex: 20, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Direct Fast Ferry: Nusa Penida → Gili Trawangan", operator: "Bali Eka Jaya", departureHub: "Banjar Nyuh Pier", arrivalHub: "Gili Trawangan", targetDate: "2027-08-21", scheduleText: "~2h 30m direct", timezone: "Asia/Makassar", localCostText: "Zero Bali backtrack!", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx" },
    { slug: "tr-gili-rinjani", orderIndex: 21, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Boat + Pickup: Gili T → Bangsal → Mount Rinjani Base", operator: "Public boat + TNGR operator", departureHub: "Gili Trawangan", arrivalHub: "Sembalun / Senaru", targetDate: "2027-08-24", scheduleText: "20m boat + 2.5h van", timezone: "Asia/Makassar", localCostText: "Included in Rinjani package", eurCost: 0, bookingLeadTime: "Pre-booked w/ Rinjani trek", bookingUrl: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/" },
    { slug: "tr-rinjani-kuta", orderIndex: 22, countryCode: "ID", mode: "SHUTTLE", title: "Transfer: Mount Rinjani → Kuta Lombok", operator: "Rinjani trek operator", departureHub: "Senaru / Sembalun", arrivalHub: "Kuta Lombok", targetDate: "2027-08-27", scheduleText: "~2.5–3h", timezone: "Asia/Makassar", localCostText: "Operator drop-off", eurCost: 0, bookingLeadTime: "Included w/ trek" },
    { slug: "tr-wanua-komodo", orderIndex: 23, countryCode: "ID", mode: "LIVEABOARD", title: "4D3N Liveaboard: Lombok → Saleh Bay → Komodo → Labuan Bajo", operator: "Wanua Adventure", departureHub: "Kayangan Port (Lombok)", arrivalHub: "Labuan Bajo Harbour", targetDate: "2027-08-28", scheduleText: "Sat Aug 28 – Tue Aug 31", timezone: "Asia/Makassar", localCostText: "~€210–€300 all-in", eurCost: 0, bookingLeadTime: "May – Early Jun 2027", bookingUrl: "https://wanuaadventure.com/", criticalWarning: "Bring dry bag, earplugs, power bank & motion-sickness tabs." },
    { slug: "tr-siem-reap-pp-hcmc", orderIndex: 24, countryCode: "KH", mode: "BUS_MINIVAN", title: "Giant Ibis Buses: Siem Reap → Phnom Penh → HCMC", operator: "Giant Ibis", departureHub: "Siem Reap", arrivalHub: "Ho Chi Minh City", targetDate: "2027-09-05", scheduleText: "Sep 5 (5.5h) & Sep 7 (6–7h via Bavet/Moc Bai)", timezone: "Asia/Phnom_Penh", localCostText: "Cross-border bus", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-hcmc-dalat-hoian", orderIndex: 25, countryCode: "VN", mode: "BUS_MINIVAN", title: "Van & VIP Sleeper: HCMC → Da Lat → Hoi An", operator: "Limousine Van / VIP Cabin Bus", departureHub: "Ho Chi Minh City", arrivalHub: "Hoi An", targetDate: "2027-09-09", scheduleText: "6.5h van + 12h overnight VIP sleeper", timezone: "Asia/Ho_Chi_Minh", localCostText: "Or fly DLI→HAN if typhoon", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en", criticalWarning: "Weather checkpoint in Da Lat — skip sleeper bus & fly DLI→HAN if severe storms hit Central VN." },
    { slug: "tr-hai-van-pass", orderIndex: 26, countryCode: "VN", mode: "BUS_MINIVAN", title: "Motorbike / Easy Rider: Hoi An → Hai Van Pass → Hue", operator: "Easy Rider / Motorbike", departureHub: "Hoi An", arrivalHub: "Hue", targetDate: "2027-09-13", scheduleText: "Full-day coastal pass", timezone: "Asia/Ho_Chi_Minh", localCostText: "40L bag sent ahead by van", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-hue-phong-nha-ninh-binh", orderIndex: 27, countryCode: "VN", mode: "BUS_MINIVAN", title: "Bus & Overnight Sleeper: Hue → Phong Nha → Ninh Binh", operator: "Regional / Sleeper Bus", departureHub: "Hue", arrivalHub: "Ninh Binh", targetDate: "2027-09-14", scheduleText: "4h bus + 8–9h overnight sleeper", timezone: "Asia/Ho_Chi_Minh", localCostText: "Overnight bus", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ninh-binh-catba-hanoi", orderIndex: 28, countryCode: "VN", mode: "FERRY_CATAMARAN", title: "Bus + Ferry: Ninh Binh → Cat Ba → Hanoi", operator: "Joint Bus + Ferry", departureHub: "Ninh Binh", arrivalHub: "Hanoi Old Quarter", targetDate: "2027-09-19", scheduleText: "4.5h to Cat Ba & 3.5h to Hanoi", timezone: "Asia/Ho_Chi_Minh", localCostText: "Combined transfer", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ha-giang-vip-loop", orderIndex: 29, countryCode: "VN", mode: "BUS_MINIVAN", title: "VIP Cabin Bus + 4D3N Ha Giang Motorbike Loop", operator: "VIP Bus + Easy Rider", departureHub: "Hanoi", arrivalHub: "Ha Giang Loop → HAN Airport", targetDate: "2027-09-23", scheduleText: "6.5h bus each way + 4D3N loop", timezone: "Asia/Ho_Chi_Minh", localCostText: "Drops near HAN airport Sep 27", eurCost: 0, bookingLeadTime: "Early Sep (2–3w ahead)" },
    { slug: "tr-lpq-nong-khiaw", orderIndex: 30, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "Minivan + Riverboat: LPQ ↔ Nong Khiaw → Muang Ngoi", operator: "Minivan + Nam Ou boat", departureHub: "LPQ Northern Terminal", arrivalHub: "Muang Ngoi", targetDate: "2027-09-29", scheduleText: "3.5h van + 1h boat", timezone: "Asia/Vientiane", localCostText: "Bring LAK cash", eurCost: 0, bookingLeadTime: "1 day prior" },
    { slug: "tr-mekong-slow-boat", orderIndex: 31, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "2-Day Mekong Slow Boat → Chiang Rai", operator: "Public Slow Boat + Border Bus", departureHub: "Luang Prabang Slow Boat Pier", arrivalHub: "Huay Xai → Chiang Rai", targetDate: "2027-10-01", scheduleText: "6–7h/day (1n Pakbeng) + Bridge #4 + 2h bus", timezone: "Asia/Vientiane", localCostText: "~$20–$30 at pier (~07:30)", eurCost: 0, bookingLeadTime: "Buy at pier ~07:30", criticalWarning: "Crosses Friendship Bridge #4 (uses 1 of 2 allowed land entries/yr + 2nd TDAC)." },
    { slug: "tr-srt-10-north-south", orderIndex: 32, countryCode: "TH", mode: "TRAIN", title: "SRT Overnight Sleeper #10: Chiang Mai → Ayutthaya → Bangkok", operator: "State Railway of Thailand", departureHub: "Chiang Mai Station", arrivalHub: "Ayutthaya (06:00) → Bangkok", targetDate: "2027-10-11", scheduleText: "~12h overnight + 1h local train", timezone: "Asia/Bangkok", localCostText: "Store bag at Ayutthaya station", eurCost: 0, bookingLeadTime: "Early Sep (2–3w ahead)", bookingUrl: "https://dticket.railway.co.th/" },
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
        sourceDoc: "SEA-2027-Bible",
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
