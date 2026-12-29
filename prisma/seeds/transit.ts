import type { PrismaClient, TransitMode } from "@prisma/client";

/**
 * Seeds the 27 non-flight overland/marine transit legs derived strictly from
 * KML Folder 02 & the Southeast Asia 2027 Master Trip Plan.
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
    { slug: "tr-phangan-samui", orderIndex: 7, countryCode: "TH", mode: "FERRY_CATAMARAN", title: "Ferry: Koh Phangan → Koh Samui (for Flight #2)", operator: "Lomprayah / Seatran", departureHub: "Thong Sala Pier", arrivalHub: "Koh Samui / USM Airport", targetDate: "2027-07-22", scheduleText: "~30m crossing", timezone: "Asia/Bangkok", localCostText: "Short ferry", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.lomprayah.com/" },
    { slug: "tr-yia-train", orderIndex: 8, countryCode: "ID", mode: "TRAIN", title: "YIA Airport Train → Yogyakarta Tugu", operator: "KAI Bandara", departureHub: "Yogyakarta Int'l Airport (YIA)", arrivalHub: "Yogyakarta Tugu Station", targetDate: "2027-07-25", scheduleText: "36m direct", timezone: "Asia/Jakarta", localCostText: "Airport rail", eurCost: 0, bookingLeadTime: "Walk-up" },
    { slug: "tr-yogya-malang-tumpak", orderIndex: 9, countryCode: "ID", mode: "TRAIN", title: "KAI Train + Driver: Yogyakarta → Malang → Tumpak Sewu", operator: "KAI Indonesia + local driver", departureHub: "Yogyakarta Tugu", arrivalHub: "Tumpak Sewu / Pronojiwo", targetDate: "2027-07-28", scheduleText: "~6h train + 2h driver", timezone: "Asia/Jakarta", localCostText: "KAI train + shared driver", eurCost: 0, bookingLeadTime: "H-45d (~Jun 13, Traveloka/Tiket.com)" },
    { slug: "tr-tumpak-bromo", orderIndex: 10, countryCode: "ID", mode: "BUS_MINIVAN", title: "Mountain Van: Tumpak Sewu → Mount Bromo", operator: "Local Driver / Van", departureHub: "Tumpak Sewu", arrivalHub: "Cemoro Lawang (Bromo)", targetDate: "2027-07-29", scheduleText: "~3.5–4h", timezone: "Asia/Jakarta", localCostText: "Shared van", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-bromo-banyuwangi", orderIndex: 11, countryCode: "ID", mode: "TRAIN", title: "Van + KAI Sri Tanjung: Bromo → Probolinggo → Banyuwangi", operator: "Van + KAI Sri Tanjung", departureHub: "Cemoro Lawang / Probolinggo", arrivalHub: "Banyuwangi Kota", targetDate: "2027-07-30", scheduleText: "1.5h van + 15:40→19:34 train", timezone: "Asia/Jakarta", localCostText: "KAI economy AC", eurCost: 0, bookingLeadTime: "H-45d (~Jun 15)" },
    { slug: "tr-ketapang-gilimanuk", orderIndex: 12, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "ASDP Ferry + Shuttle: Ketapang → Gilimanuk → Canggu", operator: "ASDP Ferry + shuttle", departureHub: "Ketapang (East Java)", arrivalHub: "Canggu (South Bali)", targetDate: "2027-08-01", scheduleText: "1h ferry (+1h WITA jump) + 4h shuttle", timezone: "Asia/Makassar", localCostText: "Public ferry + shuttle", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-bali-overland", orderIndex: 13, countryCode: "ID", mode: "SHUTTLE", title: "Grab/Driver: Canggu → Ubud → Sidemen → Amed → Padang Bai", operator: "Grab / Shared Driver", departureHub: "Canggu", arrivalHub: "Padang Bai Harbour", targetDate: "2027-08-05", scheduleText: "Aug 5–14 (~1.5h legs)", timezone: "Asia/Makassar", localCostText: "Easy 1.5h scenic drives", eurCost: 0, bookingLeadTime: "Same day", criticalWarning: "Grab/Gojek pickups blocked on Bukit Peninsula — use shared driver." },
    { slug: "tr-padang-bai-penida", orderIndex: 14, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Fast Boat: Padang Bai → Nusa Penida", operator: "Bali Eka Jaya", departureHub: "Padang Bai Harbour", arrivalHub: "Banjar Nyuh Pier", targetDate: "2027-08-14", scheduleText: "~40m", timezone: "Asia/Makassar", localCostText: "Fast boat ticket", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx" },
    { slug: "tr-penida-gili-direct", orderIndex: 15, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Direct Fast Ferry: Nusa Penida → Gili Trawangan", operator: "Bali Eka Jaya", departureHub: "Banjar Nyuh Pier", arrivalHub: "Gili Trawangan", targetDate: "2027-08-16", scheduleText: "~2h 30m direct", timezone: "Asia/Makassar", localCostText: "Zero Bali backtrack!", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://www.ekajayafastferry.com/schedule.aspx" },
    { slug: "tr-gili-rinjani", orderIndex: 16, countryCode: "ID", mode: "FERRY_CATAMARAN", title: "Boat + Pickup: Gili T → Bangsal → Mount Rinjani Base", operator: "Public boat + TNGR operator", departureHub: "Gili Trawangan", arrivalHub: "Sembalun / Senaru", targetDate: "2027-08-19", scheduleText: "20m boat + 2.5h van", timezone: "Asia/Makassar", localCostText: "Included in Rinjani package", eurCost: 0, bookingLeadTime: "Pre-booked w/ Rinjani trek", bookingUrl: "https://greenrinjani.com/how-to-book-e-rinjani-ticket/" },
    { slug: "tr-rinjani-kuta", orderIndex: 17, countryCode: "ID", mode: "SHUTTLE", title: "Transfer: Mount Rinjani → Kuta Lombok", operator: "Rinjani trek operator", departureHub: "Senaru / Sembalun", arrivalHub: "Kuta Lombok", targetDate: "2027-08-22", scheduleText: "~2.5–3h", timezone: "Asia/Makassar", localCostText: "Operator drop-off", eurCost: 0, bookingLeadTime: "Included w/ trek" },
    { slug: "tr-wanua-komodo", orderIndex: 18, countryCode: "ID", mode: "LIVEABOARD", title: "4D3N Liveaboard: Lombok → Saleh Bay → Komodo → Labuan Bajo", operator: "Wanua Adventure", departureHub: "Kayangan Port (Lombok)", arrivalHub: "Labuan Bajo Harbour", targetDate: "2027-08-24", scheduleText: "Tue Aug 24 – Fri Aug 27", timezone: "Asia/Makassar", localCostText: "~€210–€300 all-in", eurCost: 0, bookingLeadTime: "May – Early Jun 2027", bookingUrl: "https://wanuaadventure.com/", criticalWarning: "Bring dry bag, earplugs, power bank & motion-sickness tabs." },
    { slug: "tr-overland-flores", orderIndex: 19, countryCode: "ID", mode: "BUS_MINIVAN", title: "OPTIONAL Overland Flores Loop (Trans-Flores Hwy)", operator: "Shared car / scooter", departureHub: "Labuan Bajo", arrivalHub: "Wae Rebo → Bajawa → Kelimutu → LBJ", targetDate: "2027-08-29", scheduleText: "Aug 29 – Sep 4 (6n optional)", timezone: "Asia/Makassar", localCostText: "+€300 loop add-on", eurCost: 0, bookingLeadTime: "Decide in Labuan Bajo" },
    { slug: "tr-siem-reap-pp-hcmc", orderIndex: 20, countryCode: "KH", mode: "BUS_MINIVAN", title: "Giant Ibis Buses: Siem Reap → Phnom Penh → HCMC", operator: "Giant Ibis", departureHub: "Siem Reap", arrivalHub: "Ho Chi Minh City", targetDate: "2027-09-07", scheduleText: "Sep 7 (5.5h) & Sep 9 (6–7h via Bavet/Moc Bai)", timezone: "Asia/Phnom_Penh", localCostText: "Cross-border bus", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-hcmc-dalat-hoian", orderIndex: 21, countryCode: "VN", mode: "BUS_MINIVAN", title: "Van & VIP Sleeper: HCMC → Da Lat → Hoi An", operator: "Limousine Van / VIP Cabin Bus", departureHub: "Ho Chi Minh City", arrivalHub: "Hoi An", targetDate: "2027-09-11", scheduleText: "6.5h van + 12h overnight VIP sleeper", timezone: "Asia/Ho_Chi_Minh", localCostText: "Or fly DLI→HAN if typhoon", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en", criticalWarning: "Weather checkpoint in Da Lat — skip sleeper bus & fly DLI→HAN if severe storms hit Central VN." },
    { slug: "tr-hai-van-pass", orderIndex: 22, countryCode: "VN", mode: "BUS_MINIVAN", title: "Motorbike / Easy Rider: Hoi An → Hai Van Pass → Hue", operator: "Easy Rider / Motorbike", departureHub: "Hoi An", arrivalHub: "Hue", targetDate: "2027-09-15", scheduleText: "Full-day coastal pass", timezone: "Asia/Ho_Chi_Minh", localCostText: "40L bag sent ahead by van", eurCost: 0, bookingLeadTime: "1–2 days prior" },
    { slug: "tr-hue-phong-nha-ninh-binh", orderIndex: 23, countryCode: "VN", mode: "BUS_MINIVAN", title: "Bus & Overnight Sleeper: Hue → Phong Nha → Ninh Binh", operator: "Regional / Sleeper Bus", departureHub: "Hue", arrivalHub: "Ninh Binh", targetDate: "2027-09-16", scheduleText: "4h bus + 8–9h overnight sleeper", timezone: "Asia/Ho_Chi_Minh", localCostText: "Overnight bus", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ninh-binh-catba-hanoi", orderIndex: 24, countryCode: "VN", mode: "FERRY_CATAMARAN", title: "Bus + Ferry: Ninh Binh → Cat Ba → Hanoi", operator: "Joint Bus + Ferry", departureHub: "Ninh Binh", arrivalHub: "Hanoi Old Quarter", targetDate: "2027-09-21", scheduleText: "4.5h to Cat Ba & 3.5h to Hanoi", timezone: "Asia/Ho_Chi_Minh", localCostText: "Combined transfer", eurCost: 0, bookingLeadTime: "1–3 days prior", bookingUrl: "https://12go.asia/en" },
    { slug: "tr-ha-giang-vip-loop", orderIndex: 25, countryCode: "VN", mode: "BUS_MINIVAN", title: "VIP Cabin Bus + 4D3N Ha Giang Motorbike Loop", operator: "VIP Bus + Easy Rider", departureHub: "Hanoi", arrivalHub: "Ha Giang Loop → HAN Airport", targetDate: "2027-09-25", scheduleText: "6.5h bus each way + 4D3N loop", timezone: "Asia/Ho_Chi_Minh", localCostText: "Drops near HAN airport Sep 29", eurCost: 0, bookingLeadTime: "Early – Mid-Sep (2–3w ahead)" },
    { slug: "tr-lpq-nong-khiaw", orderIndex: 26, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "Minivan + Riverboat: LPQ ↔ Nong Khiaw → Muang Ngoi", operator: "Minivan + Nam Ou boat", departureHub: "LPQ Northern Terminal", arrivalHub: "Muang Ngoi", targetDate: "2027-10-01", scheduleText: "3.5h van + 1h boat", timezone: "Asia/Vientiane", localCostText: "Bring LAK cash", eurCost: 0, bookingLeadTime: "1 day prior" },
    { slug: "tr-mekong-slow-boat", orderIndex: 27, countryCode: "LA", mode: "FERRY_CATAMARAN", title: "2-Day Mekong Slow Boat → Chiang Rai", operator: "Public Slow Boat + Border Bus", departureHub: "Luang Prabang Slow Boat Pier", arrivalHub: "Huay Xai → Chiang Rai", targetDate: "2027-10-03", scheduleText: "6–7h/day (1n Pakbeng) + Bridge #4 + 2h bus", timezone: "Asia/Vientiane", localCostText: "~$20–$30 at pier (~07:30)", eurCost: 0, bookingLeadTime: "Buy at pier ~07:30", criticalWarning: "Crosses Friendship Bridge #4 (uses 1 of 2 allowed land entries/yr + 2nd TDAC)." },
    { slug: "tr-srt-10-north-south", orderIndex: 28, countryCode: "TH", mode: "TRAIN", title: "SRT Overnight Sleeper #10: Chiang Mai → Ayutthaya → Bangkok", operator: "State Railway of Thailand", departureHub: "Chiang Mai Station", arrivalHub: "Ayutthaya (06:00) → Bangkok", targetDate: "2027-10-11", scheduleText: "~12h overnight + 1h local train", timezone: "Asia/Bangkok", localCostText: "Store bag at Ayutthaya station", eurCost: 0, bookingLeadTime: "Early – Mid-Sep (2–3w ahead)", bookingUrl: "https://dticket.railway.co.th/" },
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
