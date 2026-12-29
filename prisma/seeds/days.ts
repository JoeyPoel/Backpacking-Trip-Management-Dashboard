import type { ActivityCategory, PrismaClient } from "@prisma/client";
import { MASTER_STOPS_39 } from "./stops";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

interface DayActivitySeed {
  timeSlot?: string;
  title: string;
  category: ActivityCategory;
  eurCost?: number;
  operationalWarning?: string;
  holidayClosureTag?: string;
}

interface DayHighlightOverride {
  title: string;
  summary: string;
  holidayOrClosure?: string;
  isTransitDay?: boolean;
  isBufferDay?: boolean;
  activities: DayActivitySeed[];
}

const DAY_OVERRIDES: Record<string, DayHighlightOverride> = {
  "2027-07-05": {
    title: "Depart Netherlands → Bangkok (Flight #1 PAID)",
    summary: "Overnight departure from AMS/DUS to Bangkok (BKK). Flight #1 already paid (€630).",
    isTransitDay: true,
    activities: [{ timeSlot: "Departure", title: "Flight #1 AMS/DUS → BKK (40L carry-on ≤100 ml liquids)", category: "TRANSIT", eurCost: 630 }],
  },
  "2027-07-06": {
    title: "Arrive Bangkok & Chinatown Street Food",
    summary: "Airport Rail Link into town; withdraw 20,000 THB on Visa debit (250 THB fee vs 350 THB Mastercard).",
    isTransitDay: true,
    activities: [
      { title: "Airport Rail Link + Visa ATM withdrawal (20,000 THB)", category: "ADMIN", operationalWarning: "Visa 250 THB vs Mastercard 350 THB" },
      { timeSlot: "Evening", title: "Song Wat Road & Yaowarat Chinatown street food", category: "SIGHT" },
    ],
  },
  "2027-07-07": {
    title: "Bangkok Big 3 Riverside Temples & Golden Mount",
    summary: "Grand Palace (500 THB), Wat Pho (300 THB), Wat Arun (200 THB) & Golden Mount (100 THB).",
    activities: [
      { timeSlot: "08:30", title: "Grand Palace & Wat Phra Kaew (500 THB)", category: "SIGHT", eurCost: 13.6, operationalWarning: "Strict knee/shoulder dress code" },
      { timeSlot: "11:30", title: "Wat Pho (300 THB) & Wat Arun (200 THB)", category: "SIGHT", eurCost: 13.6 },
      { timeSlot: "16:30", title: "Golden Mount (Wat Saket, 100 THB)", category: "SIGHT", eurCost: 2.7 },
    ],
  },
  "2027-07-09": {
    title: "Bangkok → Kanchanaburi",
    summary: "2.5h bus from Sai Tai Mai; Bridge over the River Kwai & Death Railway.",
    isTransitDay: true,
    activities: [
      { title: "Bus Sai Tai Mai → Kanchanaburi (~2.5h)", category: "TRANSIT" },
      { title: "River Kwai Bridge, Death Railway & Wat Tham Suea", category: "SIGHT" },
    ],
  },
  "2027-07-10": {
    title: "Erawan 7-Tier Waterfalls → SRT Sleeper Train South",
    summary: "Hike Erawan Waterfalls, transfer east to Nakhon Pathom Station, board overnight SRT Sleeper south (~10h).",
    isTransitDay: true,
    activities: [
      { title: "Erawan 7-Tier Waterfalls", category: "HIKE" },
      { timeSlot: "Evening", title: "Transfer to Nakhon Pathom → SRT Sleeper Train → Surat Thani", category: "TRANSIT", operationalWarning: "Book Apr 11 (T-90d, 08:30 Thai time)" },
    ],
  },
  "2027-07-11": {
    title: "Arrive Khao Sok Village & Night Jungle Walk",
    summary: "1.5h minivan from Surat Thani Station into Khao Sok National Park.",
    isTransitDay: true,
    activities: [
      { title: "Minivan Surat Thani → Khao Sok (1.5h)", category: "TRANSIT" },
      { timeSlot: "Evening", title: "Jungle village night walk", category: "HIKE" },
    ],
  },
  "2027-07-12": {
    title: "2D1N Cheow Lan Lake Floating Bungalows (Day 1)",
    summary: "Boat between vertical karst cliffs & explore Coral Cave (Pakarang Cave).",
    activities: [{ title: "Cheow Lan Lake bungalows & Coral Cave", category: "HIKE" }],
  },
  "2027-07-14": {
    title: "Khao Sok → Lomprayah Catamaran → Koh Tao",
    summary: "Minivan to Donsak Pier + Lomprayah catamaran to Mae Haad Pier (~5–6h total).",
    isTransitDay: true,
    activities: [{ title: "Minivan + Lomprayah Catamaran → Koh Tao", category: "TRANSIT" }],
  },
  "2027-07-15": {
    title: "Shark Bay Sunrise & Aow Leuk Snorkeling",
    summary: "Free beach snorkel (07:00–09:00) with blacktip reef sharks & sea turtles.",
    activities: [
      { timeSlot: "07:00", title: "Shark Bay blacktip reef sharks (~€3 mask rental)", category: "DIVE" },
      { title: "Aow Leuk shore snorkel & John-Suwan Viewpoint", category: "HIKE" },
    ],
  },
  "2027-07-16": {
    title: "Koh Nang Yuan Sandbar",
    summary: "Iconic twin-island sandbar snorkel & viewpoint above Koh Tao.",
    activities: [{ title: "Koh Nang Yuan sandbar & viewpoint", category: "SIGHT" }],
  },
  "2027-07-18": {
    title: "Koh Tao → Koh Phangan · Asalha Bucha (Dry Holy Day)",
    summary: "1h Lomprayah catamaran. Candlelit wian thian temple walks (alcohol suspended).",
    holidayOrClosure: "Asalha Bucha (Dry Holy Day)",
    isTransitDay: true,
    activities: [
      { title: "Lomprayah Catamaran Koh Tao → Koh Phangan (1h)", category: "TRANSIT" },
      { timeSlot: "Evening", title: "Asalha Bucha candlelit wian thian temple walk", category: "SIGHT", holidayClosureTag: "Dry holy day" },
    ],
  },
  "2027-07-19": {
    title: "Khao Phansa (Dry Day) · Bottle Beach & Than Sadet",
    summary: "Explore beaches & waterfalls during Khao Phansa holy day (or optional Ang Thong camping ~€103).",
    holidayOrClosure: "Khao Phansa (Dry Holy Day)",
    activities: [{ title: "Bottle Beach & Than Sadet Waterfall", category: "HIKE" }],
  },
  "2027-07-20": {
    title: "Official Full Moon Party — Haad Rin Beach",
    summary: "Shifted to Tue Jul 20 due to Buddhist holy days. Wear closed-toe trail runners!",
    activities: [{ timeSlot: "Night", title: "Full Moon Party at Haad Rin", category: "PARTY", operationalWarning: "Mandatory closed-toe sneakers!" }],
  },
  "2027-07-21": {
    title: "Koh Phangan Recovery Day",
    summary: "Rest & pack before Flight #2 to Singapore tomorrow.",
    isBufferDay: true,
    activities: [{ title: "Post-Full Moon beach recovery", category: "RECOVERY" }],
  },
  "2027-07-22": {
    title: "Koh Phangan → Samui → Flight #2 to Singapore",
    summary: "30m ferry to Samui → Flight #2 USM→SIN (alt KBV→SIN). Submit SGAC 72h prior.",
    isTransitDay: true,
    activities: [{ title: "Flight #2 USM/KBV → SIN (~2h direct)", category: "TRANSIT", eurCost: 120 }],
  },
  "2027-07-23": {
    title: "Singapore: Gardens by the Bay & Hawker Centers",
    summary: "Cloud Forest, Flower Dome, free Garden Rhapsody light show, Maxwell & Chinatown hawkers.",
    activities: [
      { title: "Gardens by the Bay (Cloud Forest, Flower Dome, Rhapsody)", category: "SIGHT" },
      { title: "Maxwell & Chinatown hawkers + Buddha Tooth Relic Temple", category: "SIGHT" },
    ],
  },
  "2027-07-24": {
    title: "Singapore: Haji Lane, Little India & MacRitchie",
    summary: "Sultan Mosque, Haji Lane, Little India & MacRitchie TreeTop Walk (optional Sentosa Bungy/Swing).",
    activities: [
      { title: "Sultan Mosque, Haji Lane & Little India", category: "SIGHT" },
      { title: "MacRitchie TreeTop Walk", category: "HIKE" },
    ],
  },
  "2027-07-25": {
    title: "Flight #3 Scoot TR248 SIN→YIA · Keraton & Taman Sari",
    summary: "08:00→09:30 flight (10 kg FREE) + 36m Airport Train. Visit Keraton & Taman Sari (OPEN Sunday, CLOSED Monday!).",
    isTransitDay: true,
    activities: [
      { timeSlot: "08:00", title: "Flight #3 Scoot TR248 SIN→YIA (10 kg cabin FREE)", category: "TRANSIT", eurCost: 95 },
      { timeSlot: "PM", title: "Keraton Sultan's Palace & Taman Sari Water Castle", category: "SIGHT", operationalWarning: "Closed Mondays!" },
    ],
  },
  "2027-07-26": {
    title: "Jomblang Cave — 60m Heaven's Light Rappel",
    summary: "Descend 60m vertical sinkhole for sunbeams (Keraton/Taman Sari closed Mondays).",
    holidayOrClosure: "Keraton & Taman Sari Closed Mon",
    activities: [{ title: "Jomblang Cave vertical rappel & Heaven's Light", category: "HIKE" }],
  },
  "2027-07-27": {
    title: "Borobudur Climb, Prambanan & Ramayana Ballet",
    summary: "Structure climb (pre-booked 1–2w ahead) + Prambanan + Ratu Boko sunset + 19:30 Ramayana Ballet.",
    activities: [
      { title: "Borobudur structure climb", category: "SIGHT" },
      { timeSlot: "16:30", title: "Prambanan & Ratu Boko sunset", category: "SIGHT" },
      { timeSlot: "19:30", title: "Open-air Ramayana Ballet", category: "SIGHT" },
    ],
  },
  "2027-07-28": {
    title: "KAI Train Yogyakarta → Malang → Tumpak Sewu",
    summary: "~6h KAI train + 2h driver to the 120m horseshoe waterfall curtain.",
    isTransitDay: true,
    activities: [{ title: "KAI Train + driver → Tumpak Sewu", category: "TRANSIT" }],
  },
  "2027-07-29": {
    title: "Tumpak Sewu Waterfall → Mount Bromo",
    summary: "Bamboo ladder canyon hike + 3.5h mountain van to Cemoro Lawang.",
    isTransitDay: true,
    activities: [
      { timeSlot: "07:00", title: "Tumpak Sewu bamboo ladder waterfall descent", category: "HIKE" },
      { title: "Van → Cemoro Lawang (Mount Bromo)", category: "TRANSIT" },
    ],
  },
  "2027-07-30": {
    title: "03:00 Bromo Sunrise → KAI Sri Tanjung → Banyuwangi",
    summary: "DIY walk to King Kong Hill sunrise (2–10°C), then 15:40 train Probolinggo→Banyuwangi Kota (19:34).",
    isTransitDay: true,
    activities: [
      { timeSlot: "03:00", title: "King Kong Hill sunrise over Mount Bromo", category: "HIKE", operationalWarning: "Bring MT100 puffer & headlamp" },
      { timeSlot: "15:40", title: "KAI Sri Tanjung Probolinggo → Banyuwangi Kota", category: "TRANSIT" },
    ],
  },
  "2027-07-31": {
    title: "00:30 Kawah Ijen Blue Fire & Recovery",
    summary: "Midnight trek to Blue Fire & turquoise crater lake (clear of Aug 6 first-Friday closure!).",
    activities: [
      { timeSlot: "00:30", title: "Kawah Ijen Blue Fire & crater lake", category: "HIKE" },
      { timeSlot: "PM", title: "Banyuwangi afternoon recovery", category: "RECOVERY" },
    ],
  },
  "2027-08-01": {
    title: "Ketapang → Gilimanuk Ferry (+1h WITA) → Canggu",
    summary: "1h ASDP ferry across Bali Strait + 4h shuttle south to Canggu.",
    isTransitDay: true,
    activities: [{ title: "Ketapang→Gilimanuk ferry (+1h) + shuttle to Canggu", category: "TRANSIT" }],
  },
  "2027-08-11": {
    title: "Galungan Day (East Bali) → Amed",
    summary: "Traditional Balinese Galungan bamboo penjor arches in Sidemen before driving to Amed.",
    holidayOrClosure: "Galungan (Bali Ceremonial Day)",
    activities: [{ title: "Galungan penjor arches & drive Sidemen → Amed", category: "SIGHT" }],
  },
  "2027-08-14": {
    title: "Padang Bai → 40m Eka Jaya Fast Boat → Nusa Penida",
    summary: "Cross to Banjar Nyuh Pier; cliff viewpoints & Manta Point.",
    isTransitDay: true,
    activities: [{ title: "Bali Eka Jaya fast boat Padang Bai → Nusa Penida", category: "TRANSIT" }],
  },
  "2027-08-16": {
    title: "DIRECT Eka Jaya Fast Ferry: Penida → Gili Trawangan",
    summary: "~2.5h direct crossing (zero Bali backtrack!).",
    isTransitDay: true,
    activities: [{ title: "Eka Jaya DIRECT ferry Banjar Nyuh → Gili T", category: "TRANSIT" }],
  },
  "2027-08-19": {
    title: "Gili T → Bangsal → Mount Rinjani Base",
    summary: "20m boat + operator pickup to Sembalun/Senaru for 3D2N summit trek.",
    isTransitDay: true,
    activities: [{ title: "Transfer to Rinjani base (Sembalun/Senaru)", category: "TRANSIT" }],
  },
  "2027-08-20": {
    title: "Mount Rinjani 3D2N — Day 1 Crater Rim Camp",
    summary: "Climb to crater rim camp; prepare for 02:00 summit push (0–8°C).",
    activities: [{ title: "Rinjani crater rim camp", category: "HIKE", operationalWarning: "Use collapsible container (zero plastic)" }],
  },
  "2027-08-21": {
    title: "Mount Rinjani 3,726m Summit & Segara Anak Lake",
    summary: "02:00 headlamp push to 3,726 m summit + crater lake & hot springs.",
    activities: [{ timeSlot: "02:00", title: "Rinjani 3,726 m summit + hot springs", category: "HIKE" }],
  },
  "2027-08-24": {
    title: "Wanua Adventure Komodo 4D3N Sailing (Day 1)",
    summary: "Board at Kayangan Port → Kenawa Island sunset.",
    isTransitDay: true,
    activities: [{ title: "Board Wanua 4D3N liveaboard (Tue Aug 24 sailing)", category: "DIVE" }],
  },
  "2027-08-25": {
    title: "Saleh Bay Dawn Whale Sharks (Komodo Day 2)",
    summary: "Swim alongside wild whale sharks at sunrise in Saleh Bay.",
    activities: [{ timeSlot: "Dawn", title: "Saleh Bay whale sharks snorkel", category: "DIVE" }],
  },
  "2027-08-26": {
    title: "Komodo Dragons, Long Pink Beach & Padar Island",
    summary: "Komodo dragon walk, pink sand snorkeling & Padar Island sunrise viewpoint.",
    activities: [{ title: "Komodo dragons, Pink Beach & Padar Island", category: "HIKE" }],
  },
  "2027-08-27": {
    title: "Dock Labuan Bajo + Sea Buffer",
    summary: "Disembark in Labuan Bajo; glowing neon-blue Rangko Cave & Batu Cermin.",
    isBufferDay: true,
    activities: [{ title: "Labuan Bajo buffer & Rangko Cave", category: "SIGHT" }],
  },
  "2027-08-29": {
    title: "Decision Point: Overland Flores Loop (+6n) or Fly Out",
    summary: "Start Trans-Flores Hwy (Wae Rebo, Bajawa, Kelimutu) OR fly Scoot LBJ→SIN to Siem Reap.",
    isTransitDay: true,
    activities: [{ title: "Depart Labuan Bajo eastward (Optional Flores Loop)", category: "TRANSIT" }],
  },
  "2027-09-04": {
    title: "Flight #4 LBJ → KUL/SIN → Siem Reap (SAI)",
    summary: "AirAsia AK311 LBJ→KUL (15:00→18:25) onward to Siem Reap. Zero Bali backtrack!",
    isTransitDay: true,
    activities: [{ timeSlot: "15:00", title: "Flight #4 LBJ → KUL/SIN → SAI", category: "TRANSIT", eurCost: 155 }],
  },
  "2027-09-12": {
    title: "Da Lat Canyoning & Central VN Weather Checkpoint",
    summary: "Datanla Waterfall canyoning (~€58–€68) + check Central VN storm radar (fly DLI→HAN if typhoon!).",
    activities: [
      { title: "Datanla 25m waterfall canyoning", category: "HIKE", eurCost: 63 },
      { title: "Check Central VN typhoon forecast", category: "ADMIN", operationalWarning: "Fly DLI→HAN if severe storm" },
    ],
  },
  "2027-09-15": {
    title: "Hai Van Pass Motorbike / Easy Rider → Hue",
    summary: "Full-day coastal mountain pass (40L bag sent ahead by van).",
    isTransitDay: true,
    activities: [{ title: "Hai Van Pass motorbike / Easy Rider → Hue", category: "TRANSIT" }],
  },
  "2027-09-25": {
    title: "Ha Giang Loop 4D3N (Day 1 — VIP Bus + Quan Ba)",
    summary: "6.5h VIP cabin bus north → golden autumn mountains & Heaven Gate.",
    isTransitDay: true,
    activities: [{ title: "Ha Giang Loop Day 1: Quan Ba & Yen Minh", category: "HIKE" }],
  },
  "2027-09-29": {
    title: "Flight #5: Hanoi (HAN) → Luang Prabang (LPQ)",
    summary: "1h 10m direct (skips 22h sleeper bus); Ha Giang bus drops near HAN airport.",
    isTransitDay: true,
    activities: [{ title: "Flight #5 HAN → LPQ (1h 10m direct)", category: "TRANSIT", eurCost: 100 }],
  },
  "2027-10-03": {
    title: "2-Day Mekong Slow Boat (Day 1 → Pakbeng)",
    summary: "Buy ticket directly at LPQ Slow Boat Pier (~07:30, ~$20–$30). 6–7h riverboat.",
    isTransitDay: true,
    activities: [{ timeSlot: "07:30", title: "Mekong Slow Boat LPQ → Pakbeng", category: "TRANSIT" }],
  },
  "2027-10-04": {
    title: "Slow Boat Day 2 → Huay Xai → Chiang Rai",
    summary: "Friendship Bridge #4 into Thailand (2nd TDAC + 1 of 2 land entries/yr) → 2h bus to Chiang Rai.",
    isTransitDay: true,
    activities: [{ title: "Pakbeng → Huay Xai → Bridge #4 → Chiang Rai", category: "TRANSIT" }],
  },
  "2027-10-08": {
    title: "Pai → Pa Pae Meditation Retreat (Hwy 1095) → Chiang Mai",
    summary: "Optional stop at Pa Pae (~€40 / 1,500 THB, cash/Wise only, no ATM) on return to Chiang Mai.",
    isTransitDay: true,
    activities: [{ title: "Minivan Pai → Chiang Mai (via Pa Pae Hwy 1095)", category: "TRANSIT" }],
  },
  "2027-10-11": {
    title: "Chiang Mai → SRT Overnight Sleeper #10 South",
    summary: "Board overnight sleeper (~12h) to Ayutthaya.",
    isTransitDay: true,
    activities: [{ timeSlot: "Evening", title: "SRT Sleeper Train #10 Chiang Mai → Ayutthaya", category: "TRANSIT" }],
  },
  "2027-10-12": {
    title: "Ayutthaya Ruins Stop (06:00) → Bangkok Finale",
    summary: "Store bag at Ayutthaya Station; Wat Mahathat, Wat Chaiwatthanaram → 1h train to BKK.",
    isTransitDay: true,
    activities: [{ timeSlot: "06:00", title: "Ayutthaya ruined Siam temples → Bangkok", category: "SIGHT" }],
  },
  "2027-10-14": {
    title: "Fly Home: Bangkok (BKK) → AMS/DUS (Flight #6)",
    summary: "Final morning street food, laundry & Flight #6 home to the Netherlands.",
    isTransitDay: true,
    activities: [{ title: "Flight #6 BKK → AMS/DUS", category: "TRANSIT", eurCost: 600 }],
  },
};

function isoAddDays(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function getWeekday(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  return WEEKDAYS[dt.getUTCDay()] ?? "Mon";
}

function findStopForDate(iso: string) {
  // Handle split Nong Khiaw (Oct 1-2) inside Luang Prabang (Sep 29-Oct 3)
  if (iso === "2027-10-01") return MASTER_STOPS_39.find((s) => s.slug === "nong-khiaw")!;
  if (iso === "2027-10-02") return MASTER_STOPS_39.find((s) => s.slug === "luang-prabang")!;
  if (iso === "2027-07-05") return MASTER_STOPS_39[0]!;
  if (iso === "2027-10-14") return MASTER_STOPS_39[MASTER_STOPS_39.length - 1]!;

  for (const s of MASTER_STOPS_39) {
    if (s.slug === "nong-khiaw") continue;
    if (iso >= s.startDate && iso < s.endDate) return s;
  }
  return MASTER_STOPS_39[MASTER_STOPS_39.length - 1]!;
}

/**
 * Seeds all 102 calendar days (`Day 1: Mon Jul 5, 2027` → `Day 102: Thu Oct 14, 2027`)
 * linked cleanly to the 39 bases & exact highlights from the provided trip bible.
 */
export async function seedDays(
  prisma: PrismaClient,
  tripId: string,
  stopIds: Record<string, string>,
): Promise<number> {
  const startIso = "2027-07-05";
  const endIso = "2027-10-14";
  const stageCountryBySlug: Record<string, string> = {
    "stage-th-south": "TH",
    "stage-sg": "SG",
    "stage-id": "ID",
    "stage-kh": "KH",
    "stage-vn": "VN",
    "stage-la": "LA",
    "stage-th-north": "TH",
  };

  let cur = startIso;
  let dayNum = 1;
  while (cur <= endIso) {
    const stop = findStopForDate(cur);
    const stopId = stopIds[stop.slug];
    if (!stopId) throw new Error(`Missing stopId for ${stop.slug}`);
    const countryCode = stageCountryBySlug[stop.stageSlug] ?? "TH";
    const override = DAY_OVERRIDES[cur];

    const daySlug = `day-${String(dayNum).padStart(3, "0")}-${cur}`;
    const dayRow = await prisma.itineraryDay.upsert({
      where: { tripId_date: { tripId, date: cur } },
      create: {
        tripId,
        slug: daySlug,
        dayNumber: dayNum,
        date: cur,
        dayOfWeek: getWeekday(cur),
        stopId,
        countryCode,
        timezone: stop.timezone,
        title: override?.title ?? `${stop.title.replace(/^\d+\.\s*/, "")} — Explore`,
        summary: override?.summary ?? (stop.notes ?? stop.location),
        holidayOrClosure: override?.holidayOrClosure ?? null,
        isTransitDay: override?.isTransitDay ?? false,
        isBufferDay: override?.isBufferDay ?? false,
      },
      update: {
        slug: daySlug,
        dayNumber: dayNum,
        dayOfWeek: getWeekday(cur),
        stopId,
        countryCode,
        timezone: stop.timezone,
        title: override?.title ?? `${stop.title.replace(/^\d+\.\s*/, "")} — Explore`,
        summary: override?.summary ?? (stop.notes ?? stop.location),
        holidayOrClosure: override?.holidayOrClosure ?? null,
        isTransitDay: override?.isTransitDay ?? false,
        isBufferDay: override?.isBufferDay ?? false,
      },
    });

    await prisma.dayActivity.deleteMany({ where: { dayId: dayRow.id, isUserCreated: false } });

    const acts: DayActivitySeed[] = override?.activities ?? [
      {
        title: `Explore ${stop.title.replace(/^\d+\.\s*/, "")}`,
        category: stop.category === "MOUNTAIN_TREK" ? "HIKE" : stop.category === "LIVEABOARD_SEA" ? "DIVE" : "SIGHT",
      },
    ];

    for (let i = 0; i < acts.length; i += 1) {
      const a = acts[i]!;
      await prisma.dayActivity.create({
        data: {
          slug: `${daySlug}-act-${i + 1}`,
          dayId: dayRow.id,
          orderIndex: i + 1,
          timeSlot: a.timeSlot ?? null,
          title: a.title,
          category: a.category,
          eurCost: a.eurCost ?? null,
          operationalWarning: a.operationalWarning ?? null,
          holidayClosureTag: a.holidayClosureTag ?? null,
          verificationStatus: "VERIFIED_IN_DOC",
          isUserCreated: false,
        },
      });
    }

    cur = isoAddDays(cur, 1);
    dayNum += 1;
  }

  return dayNum - 1;
}
