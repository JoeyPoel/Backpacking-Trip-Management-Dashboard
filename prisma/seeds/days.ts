import type { ActivityCategory, PrismaClient } from "@prisma/client";
import { MASTER_STOPS_45 } from "./stops";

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
    summary: "Overnight Flight #1 AMS/DUS → BKK (€630 already paid). Have Flight #2 booked before check-in as exit proof.",
    isTransitDay: true,
    activities: [
      { timeSlot: "Departure", title: "Flight #1 AMS/DUS → BKK (40L carry-on ≤100 ml liquids)", category: "TRANSIT", eurCost: 630 },
    ],
  },
  "2027-07-06": {
    title: "Arrive Bangkok & SuperRich Cash Swap",
    summary: "Airport Rail Link into town; swap €500 crisp EUR cash at SuperRich (~0.2% spread) to avoid Thai ATM fees.",
    isTransitDay: true,
    activities: [
      { title: "Airport Rail Link + SuperRich €500 crisp EUR swap", category: "ADMIN", operationalWarning: "Avoids Thai ATM fees (250–350 THB)" },
      { timeSlot: "Evening", title: "Song Wat Road & Chinatown street food", category: "SIGHT" },
    ],
  },
  "2027-07-07": {
    title: "Bangkok Big 3 Riverside Temples & Golden Mount",
    summary: "Grand Palace (08:30, 500 THB), Wat Pho (300 THB), Wat Arun (200 THB) & Golden Mount.",
    activities: [
      { timeSlot: "08:30", title: "Grand Palace & Wat Phra Kaew (500 THB)", category: "SIGHT", eurCost: 13.6, operationalWarning: "Strict knee/shoulder dress code" },
      { timeSlot: "11:30", title: "Wat Pho (300 THB) & Wat Arun (200 THB)", category: "SIGHT", eurCost: 13.6 },
      { timeSlot: "16:30", title: "Golden Mount (Wat Saket)", category: "SIGHT" },
    ],
  },
  "2027-07-09": {
    title: "Bangkok → Kanchanaburi",
    summary: "2.5h bus from Sai Tai Mai; Bridge over the River Kwai, Death Railway & Wat Tham Suea.",
    isTransitDay: true,
    activities: [
      { title: "Bus Sai Tai Mai → Kanchanaburi (~2.5h)", category: "TRANSIT" },
      { title: "Bridge over the River Kwai, Death Railway & Wat Tham Suea", category: "SIGHT" },
    ],
  },
  "2027-07-10": {
    title: "Erawan 7-Tier Waterfalls → SRT Express #85 South",
    summary: "Hike Erawan Waterfalls (300 THB), evening transfer to Nakhon Pathom Station → SRT Express #85 (20:52 → Surat Thani Phunphin 06:23 AM).",
    isTransitDay: true,
    activities: [
      { title: "Erawan 7-Tier Waterfalls (300 THB)", category: "HIKE", eurCost: 8.2 },
      { timeSlot: "20:52", title: "SRT Express #85 Nakhon Pathom → Surat Thani Phunphin (06:23)", category: "TRANSIT", operationalWarning: "Book T-30d (~Jun 10)!" },
    ],
  },
  "2027-07-11": {
    title: "Arrive Khao Sok Village & Guided Jungle Night Walk",
    summary: "06:23 arrive Surat Thani Phunphin → 1.5h minivan to Khao Sok National Park.",
    isTransitDay: true,
    activities: [
      { title: "Minivan Surat Thani Phunphin → Khao Sok (1.5h)", category: "TRANSIT" },
      { timeSlot: "Evening", title: "Guided jungle night walk", category: "HIKE" },
    ],
  },
  "2027-07-12": {
    title: "2D1N Cheow Lan Lake Shared Dorm Raft Tour (Day 1)",
    summary: "Book hostel shared dorm raft tour (~2,500–3,500 THB) to avoid 6,000 THB solo bungalow surcharge. Coral Cave only (Nam Talu closed Jun 1–Nov 30).",
    activities: [
      { title: "Cheow Lan Lake floating raft dorm & Coral Cave", category: "HIKE", operationalWarning: "Nam Talu Cave closed Jun 1–Nov 30!" },
    ],
  },
  "2027-07-14": {
    title: "Khao Sok → Lomprayah Catamaran → Koh Tao",
    summary: "Minivan to Donsak Pier + Lomprayah catamaran to Mae Haad Pier (dry Gulf rain shadow).",
    isTransitDay: true,
    activities: [{ title: "Minivan + Lomprayah Catamaran → Koh Tao", category: "TRANSIT" }],
  },
  "2027-07-15": {
    title: "Shark Bay Sunrise & Aow Leuk Snorkeling",
    summary: "Sunrise snorkel (07:00–09:00) for blacktip reef sharks, Aow Leuk shore snorkel & John-Suwan Viewpoint.",
    activities: [
      { timeSlot: "07:00", title: "Shark Bay blacktip reef sharks", category: "DIVE" },
      { title: "Aow Leuk shore snorkel & John-Suwan Viewpoint", category: "HIKE" },
    ],
  },
  "2027-07-16": {
    title: "Koh Nang Yuan Sandbar (250 THB)",
    summary: "Iconic twin-island sandbar snorkel & viewpoint above Koh Tao.",
    activities: [{ title: "Koh Nang Yuan sandbar & viewpoint (250 THB)", category: "SIGHT", eurCost: 6.8 }],
  },
  "2027-07-18": {
    title: "Koh Tao → Koh Phangan · Asalha Bucha (Dry Holy Day)",
    summary: "1h Lomprayah catamaran. Candlelit temple walks (alcohol suspended).",
    holidayOrClosure: "Asalha Bucha (Dry Holy Day)",
    isTransitDay: true,
    activities: [
      { title: "Lomprayah Catamaran Koh Tao → Koh Phangan (1h)", category: "TRANSIT" },
      { timeSlot: "Evening", title: "Asalha Bucha candlelit temple walk", category: "SIGHT", holidayClosureTag: "Dry holy day" },
    ],
  },
  "2027-07-19": {
    title: "Khao Phansa (Dry Day) · Bottle Beach & Than Sadet",
    summary: "Explore Bottle Beach & Than Sadet Waterfall during Khao Phansa holy day.",
    holidayOrClosure: "Khao Phansa (Dry Holy Day)",
    activities: [{ title: "Bottle Beach & Than Sadet Waterfall", category: "HIKE" }],
  },
  "2027-07-20": {
    title: "Official Shifted Full Moon Party — Haad Rin",
    summary: "Shifted to Tue Jul 20 due to Buddhist holy days. Wear closed-toe trail runners!",
    activities: [
      { timeSlot: "Night", title: "Full Moon Party at Haad Rin", category: "PARTY", operationalWarning: "Mandatory closed-toe shoes!" },
    ],
  },
  "2027-07-21": {
    title: "Koh Phangan Recovery Day (Replaces Koh Samui)",
    summary: "Full recovery day on quiet northern beaches (or optional Ang Thong Marine Park day boat).",
    isBufferDay: true,
    activities: [{ title: "Recovery day on northern beaches (opt. Ang Thong boat)", category: "RECOVERY" }],
  },
  "2027-07-22": {
    title: "Cross to Krabi Mainland · Ao Luk / Bor Thor Cave Art",
    summary: "Ferry + van across to Andaman coast (absorbs cut Samui & Phang Nga sprawl). Sheltered mangrove kayak to 3,000-yr cave art at Tham Phi Hua To.",
    isTransitDay: true,
    activities: [
      { title: "Ferry + van Koh Phangan → Krabi Mainland (Ao Nang / Nong Thale)", category: "TRANSIT" },
      { title: "Ao Luk / Bor Thor mangrove kayak to Tham Phi Hua To", category: "HIKE" },
    ],
  },
  "2027-07-23": {
    title: "Dragon's Crest (Ngon Nak Nature Trail)",
    summary: "07:30 start (200 THB; gate closes strictly at 14:00!) + chill afternoon.",
    activities: [
      { timeSlot: "07:30", title: "Dragon's Crest (Ngon Nak) summit hike (200 THB)", category: "HIKE", eurCost: 5.4, operationalWarning: "Gate closes strictly at 14:00!" },
      { timeSlot: "PM", title: "Afternoon chill / beach recovery", category: "RECOVERY" },
    ],
  },
  "2027-07-24": {
    title: "Wat Tham Suea, Emerald Pool & Khlong Thom Hot Springs",
    summary: "1,260 steps at Tiger Cave Temple + Emerald Pool (400 THB; Blue Pool closed May–Oct) & Khlong Thom Hot Springs.",
    holidayOrClosure: "Blue Pool Closed (May–Oct)",
    activities: [
      { timeSlot: "AM", title: "Wat Tham Suea (Krabi Tiger Cave Temple — 1,260 steps)", category: "HIKE" },
      { timeSlot: "PM", title: "Emerald Pool (400 THB) & Khlong Thom Hot Springs", category: "SIGHT", eurCost: 10.9, holidayClosureTag: "Blue Pool closed May–Oct" },
    ],
  },
  "2027-07-25": {
    title: "15m Longtail → Railay & Tonsai Peninsula",
    summary: "Boat-only climber cove at Tonsai Beach; quiet sunset evenings after day-trippers leave.",
    isTransitDay: true,
    activities: [
      { title: "15m longtail boat Ao Nang → Tonsai / Railay", category: "TRANSIT" },
      { title: "Tonsai Beach & cliffside sunset", category: "RECOVERY" },
    ],
  },
  "2027-07-26": {
    title: "Railay / Tonsai Climbing (Basecamp Tonsai)",
    summary: "Guided beginner cliff rock climbing with Basecamp Tonsai (skip Deep Water Soloing if July swells are rough or uninsured).",
    activities: [
      { title: "Guided beginner cliff climbing (Basecamp Tonsai)", category: "HIKE", operationalWarning: "Skip DWS if July swell rough or uninsured" },
    ],
  },
  "2027-07-27": {
    title: "Large Passenger Ferry → Phi Phi Islands",
    summary: "Smoother large passenger ferry in July; Phi Phi Viewpoint & evening island atmosphere.",
    isTransitDay: true,
    activities: [
      { title: "Large passenger ferry Railay → Phi Phi", category: "TRANSIT" },
      { title: "Phi Phi Viewpoint & sunset", category: "SIGHT" },
    ],
  },
  "2027-07-28": {
    title: "King's Birthday · 07:00 Maya Bay → Krabi Town Buffer",
    summary: "07:00 longtail to Maya Bay (400 THB; knee-deep wading only, swimming banned, closes Aug 1–Sep 30) & Pileh Lagoon → afternoon ferry to Krabi Town buffer.",
    holidayOrClosure: "King's Birthday (Thailand) · Pre-Aug 1 Maya Bay Closure",
    isTransitDay: true,
    isBufferDay: true,
    activities: [
      { timeSlot: "07:00", title: "Maya Bay (400 THB) & Pileh Lagoon longtail", category: "DIVE", eurCost: 10.9, operationalWarning: "Knee-deep wading only; closes Aug 1–Sep 30" },
      { timeSlot: "PM", title: "Ferry Phi Phi → Krabi Town (replaces Ko Lanta buffer)", category: "TRANSIT" },
    ],
  },
  "2027-07-29": {
    title: "Flight #2: Krabi (KBV) → Singapore (Scoot TR685)",
    summary: "20m ride to KBV → Scoot TR685 17:25 → 20:20 (10 kg cabin FREE). Submit SGAC #1 ≤3d prior!",
    isTransitDay: true,
    activities: [
      { timeSlot: "17:25", title: "Flight #2 Scoot TR685 KBV → SIN (10 kg FREE)", category: "TRANSIT", eurCost: 65, operationalWarning: "Thailand 30d exit proof" },
    ],
  },
  "2027-07-30": {
    title: "Singapore: Gardens by the Bay & Hawker Centers",
    summary: "Cloud Forest, Flower Dome, free Garden Rhapsody light show, Maxwell & Chinatown hawkers, Buddha Tooth Relic Temple.",
    activities: [
      { title: "Gardens by the Bay (Cloud Forest, Flower Dome, Rhapsody)", category: "SIGHT" },
      { title: "Maxwell & Chinatown hawkers + Buddha Tooth Relic Temple", category: "SIGHT" },
    ],
  },
  "2027-07-31": {
    title: "Singapore: Haji Lane, Little India & MacRitchie",
    summary: "Sultan Mosque, Haji Lane, Little India & MacRitchie TreeTop Walk.",
    activities: [
      { title: "Sultan Mosque, Haji Lane & Little India", category: "SIGHT" },
      { title: "MacRitchie TreeTop Walk", category: "HIKE" },
    ],
  },
  "2027-08-01": {
    title: "ID Day 1 · Flight #3 TR248 SIN→YIA · Keraton & Taman Sari",
    summary: "Scoot TR248 08:00→09:30 + 36m Airport Train. Visit Keraton (<14:00, closed Mon!) & Taman Sari (<15:00).",
    isTransitDay: true,
    activities: [
      { timeSlot: "08:00", title: "Flight #3 Scoot TR248 SIN → YIA (09:30, 10 kg FREE)", category: "TRANSIT", eurCost: 110 },
      { timeSlot: "PM", title: "Keraton Sultan's Palace (<14:00) & Taman Sari (<15:00)", category: "SIGHT", operationalWarning: "Keraton closed Mondays!" },
    ],
  },
  "2027-08-02": {
    title: "Jomblang Cave 60m Rappel (Heaven's Light)",
    summary: "Keraton closed Mondays — great day for 60m vertical sinkhole rappel into Jomblang Cave.",
    holidayOrClosure: "Keraton Closed Mondays",
    activities: [{ title: "Jomblang Cave 60m vertical rappel & Heaven's Light", category: "HIKE" }],
  },
  "2027-08-03": {
    title: "Borobudur, Prambanan & Tuesday 19:30 Ramayana Ballet",
    summary: "Pre-booked Borobudur structure climb (IDR 455k) + Prambanan (IDR 400k) + Ratu Boko sunset + open-air Ramayana Ballet.",
    activities: [
      { title: "Borobudur Temple Structure climb (IDR 455k)", category: "SIGHT", eurCost: 22.9 },
      { timeSlot: "16:30", title: "Prambanan (IDR 400k) & Ratu Boko sunset", category: "SIGHT", eurCost: 20.1 },
      { timeSlot: "19:30", title: "Open-air Ramayana Ballet (Tuesday)", category: "SIGHT" },
    ],
  },
  "2027-08-04": {
    title: "KA Malioboro Ekspres (10:50→17:30) → Tumpak Sewu",
    summary: "Train Yogya→Malang (10:50→17:30) + 2h driver to Pronojiwo.",
    isTransitDay: true,
    activities: [{ timeSlot: "10:50", title: "KA Malioboro Ekspres Yogya→Malang + 2h driver to Pronojiwo", category: "TRANSIT", operationalWarning: "Book H-45d (~Jun 20)" }],
  },
  "2027-08-05": {
    title: "07:00 Tumpak Sewu Waterfall → Mount Bromo",
    summary: "Bamboo-ladder descent into 120m horseshoe canyon under Mt. Semeru + 3.5h mountain van to Cemoro Lawang.",
    isTransitDay: true,
    activities: [
      { timeSlot: "07:00", title: "Tumpak Sewu bamboo-ladder descent", category: "HIKE" },
      { title: "3.5h van → Cemoro Lawang (Mount Bromo)", category: "TRANSIT", operationalWarning: "Pre-book bromotenggersemeru.id (IDR 255k)" },
    ],
  },
  "2027-08-06": {
    title: "03:00 Bromo Sunrise → 14:59 KA Sri Tanjung → Banyuwangi",
    summary: "King Kong Hill sunrise (2–5°C), leave Cemoro Lawang by 11:30 → 14:59 KA Sri Tanjung (updated GAPEKA time, NOT 15:40!) → Banyuwangi Kota 19:35.",
    holidayOrClosure: "Ijen Clean Friday (Climbed Tomorrow)",
    isTransitDay: true,
    activities: [
      { timeSlot: "03:00", title: "King Kong Hill DIY sunrise (2–5°C)", category: "HIKE", operationalWarning: "MT100 puffer, beanie & gloves" },
      { timeSlot: "14:59", title: "KA Sri Tanjung Probolinggo → Banyuwangi Kota (19:35)", category: "TRANSIT", operationalWarning: "UPDATED 14:59 (not 15:40)!" },
    ],
  },
  "2027-08-07": {
    title: "Sat 00:30 Kawah Ijen Blue Fire (Clears Clean Friday!)",
    summary: "Pre-booked e-ticket (IDR 150k) + doctor health cert ≤3d old + dual-cartridge gas mask. Full recovery night afterward.",
    activities: [
      { timeSlot: "00:30", title: "Kawah Ijen Blue Fire & acid crater lake", category: "HIKE", operationalWarning: "Doctor health cert ≤3d + gas mask" },
      { timeSlot: "PM", title: "Recovery afternoon & night", category: "RECOVERY" },
    ],
  },
  "2027-08-08": {
    title: "Love Bali Levy → Ketapang Ferry (+1h) → Uluwatu",
    summary: "Pay Love Bali Levy (IDR 150k) online → 1h Ketapang→Gilimanuk ferry (+1h WITA clock) + shuttle to Uluwatu (replaces Canggu).",
    isTransitDay: true,
    activities: [{ title: "Ketapang → Gilimanuk ferry (+1h WITA) + shuttle → Uluwatu", category: "TRANSIT" }],
  },
  "2027-08-10": {
    title: "Arrive Ubud (1 Day Before Galungan!)",
    summary: "Arrive Tue Aug 10 so Wednesday temple processions & roadblocks don't stall your transfer.",
    isTransitDay: true,
    activities: [
      { title: "Transfer Uluwatu → Ubud (1d before Galungan)", category: "TRANSIT" },
      { title: "Campuhan Ridge Walk", category: "HIKE" },
    ],
  },
  "2027-08-11": {
    title: "Galungan in Ubud — Bamboo Penjor Arches",
    summary: "Bamboo penjor street arches across every village! Tirta Empul holy spring purification (melukat) & Tegalalang.",
    holidayOrClosure: "Galungan (Bali Ceremonial Day)",
    activities: [{ title: "Galungan ceremonies & Tirta Empul melukat", category: "SIGHT" }],
  },
  "2027-08-13": {
    title: "Ubud → Consolidated East Bali (Sidemen & Amed)",
    summary: "3n East Bali base combining Sidemen valleys, Gembleng, Tenganan, Pura Besakih, Lahangan Sweet & Tulamben shipwreck.",
    isTransitDay: true,
    activities: [{ title: "Move to East Bali base (Sidemen & Amed)", category: "TRANSIT" }],
  },
  "2027-08-16": {
    title: "Padang Bai → Bali Eka Jaya Fast Boat → Nusa Penida",
    summary: "Check BMKG Lombok Strait swell forecasts before crossing to Nusa Penida.",
    isTransitDay: true,
    activities: [{ title: "Bali Eka Jaya fast boat Padang Bai → Nusa Penida", category: "TRANSIT", operationalWarning: "Check BMKG Lombok Strait swell" }],
  },
  "2027-08-17": {
    title: "Indonesian Independence Day · Penida Cliffs & Manta Point",
    summary: "Kelingking, Broken Beach, Angel's Billabong, Diamond Beach & Manta Point snorkeling.",
    holidayOrClosure: "Indonesian Independence Day",
    activities: [{ title: "Nusa Penida cliffs & Manta Point snorkel", category: "DIVE" }],
  },
  "2027-08-18": {
    title: "DIRECT Eka Jaya Fast Ferry: Penida → Gili T / Gili Air",
    summary: "~2.5h direct crossing (zero Bali backtrack). Gili Air recommended for quieter pre-Rinjani sleep.",
    isTransitDay: true,
    activities: [{ title: "Eka Jaya DIRECT ferry Penida → Gili T / Gili Air (~2.5h)", category: "TRANSIT" }],
  },
  "2027-08-20": {
    title: "Gili → Bangsal → Rinjani Base Night (Medical Check)",
    summary: "Mandatory Fri Aug 20 base-village night! Complete ≤1-day medical check; verify eRinjani permit, prior-hike proof & partner insurance.",
    isTransitDay: true,
    activities: [{ title: "20m boat to Bangsal → Senaru/Sembalun (≤1d medical check)", category: "ADMIN", operationalWarning: "eRinjani + prior-hike proof + medical check" }],
  },
  "2027-08-21": {
    title: "Mount Rinjani 3D2N — Day 1 Crater Rim Camp",
    summary: "Climb to crater rim camp; prepare for 02:00 summit push (1.6–5°C windchill).",
    activities: [{ title: "Rinjani Day 1: crater rim camp", category: "HIKE", operationalWarning: "Collapsible container (zero plastic)" }],
  },
  "2027-08-22": {
    title: "Mount Rinjani 3,726m Summit & Segara Anak Crater Lake",
    summary: "02:00 headlamp summit push (3,726 m) + crater lake & hot springs.",
    activities: [{ timeSlot: "02:00", title: "Rinjani 3,726 m summit push + hot springs", category: "HIKE" }],
  },
  "2027-08-23": {
    title: "Descend Rinjani → Senggigi Recovery (Saves ~5h!)",
    summary: "Replaces Kuta Lombok — immediate massage/sleep, 25m inside Wanua free Bangsal pickup zone.",
    isTransitDay: true,
    isBufferDay: true,
    activities: [{ title: "Transfer to Senggigi recovery stay & massage", category: "RECOVERY" }],
  },
  "2027-08-24": {
    title: "Wanua Adventure Komodo 4D3N Liveaboard (Day 1)",
    summary: "Tuesday Aug 24 sailing from Kayangan Port (IDR 3.5M deck / 4.0M cabin incl. SiOra). 1,000/day SiOra quota & Jan 2026 night-sailing ban.",
    isTransitDay: true,
    activities: [{ title: "Board Wanua 4D3N liveaboard (Kayangan Port → Kenawa)", category: "DIVE" }],
  },
  "2027-08-25": {
    title: "Saleh Bay Dawn Whale Sharks (Komodo Day 2)",
    summary: "Swim with wild whale sharks at dawn in Saleh Bay.",
    activities: [{ timeSlot: "Dawn", title: "Saleh Bay whale sharks snorkel", category: "DIVE" }],
  },
  "2027-08-26": {
    title: "Komodo Dragons, Long Pink Beach & Padar Island",
    summary: "Komodo dragons, Long Pink Beach & Padar Island views.",
    activities: [{ title: "Komodo dragons, Pink Beach & Padar Island", category: "HIKE" }],
  },
  "2027-08-27": {
    title: "Dock Labuan Bajo · 41h Sea/Ash Buffer",
    summary: "Disembark in Labuan Bajo; neon-blue Rangko Cave & Batu Cermin Cave.",
    isBufferDay: true,
    activities: [{ title: "Rangko Cave & Batu Cermin Cave", category: "SIGHT" }],
  },
  "2027-08-29": {
    title: "ID Day 29 Exit · Flight #4A TR291 LBJ → SIN Transit",
    summary: "Scoot TR291 09:40→12:55 (exits cleanly before Day 30 — zero e-VOA extension!). SGAC #2 + Jewel Rain Vortex + overnight pod.",
    isTransitDay: true,
    isBufferDay: true,
    activities: [
      { timeSlot: "09:40", title: "Flight #4A Scoot TR291 LBJ → SIN (12:55, 10 kg FREE)", category: "TRANSIT", eurCost: 120 },
      { timeSlot: "PM", title: "Jewel Rain Vortex & overnight transit pod", category: "RECOVERY" },
    ],
  },
  "2027-08-30": {
    title: "Flight #4B SQ164 SIN → Siem Reap (SAI)",
    summary: "Singapore Airlines SQ164 08:25→09:40 (25 kg checked bag FREE). $30 e-Visa + free e-Arrival.",
    isTransitDay: true,
    activities: [
      { timeSlot: "08:25", title: "Flight #4B SQ164 SIN → SAI (09:40, 25 kg FREE)", category: "TRANSIT", eurCost: 160 },
    ],
  },
  "2027-09-02": {
    title: "6h Giant Ibis Bus: Siem Reap → Phnom Penh",
    summary: "Travel south; Royal Palace, Tuol Sleng (S-21) & Choeung Ek Killing Fields.",
    isTransitDay: true,
    activities: [{ title: "Giant Ibis bus Siem Reap → Phnom Penh (6h)", category: "TRANSIT" }],
  },
  "2027-09-04": {
    title: "Cross-Border Giant Ibis Bus via Bavet/Moc Bai → HCMC",
    summary: "Avoid closed TH–KH border; Bavet/Moc Bai into Vietnam is open (45d visa-free Dutch passport).",
    isTransitDay: true,
    activities: [{ title: "Giant Ibis bus Phnom Penh → Bavet/Moc Bai → HCMC", category: "TRANSIT" }],
  },
  "2027-09-06": {
    title: "6.5h Van: HCMC → Da Lat (Weather Checkpoint)",
    summary: "Cool pine highlands; Datanla Waterfall Canyoning (~$63–$73), Pongour & Crazy House.",
    isTransitDay: true,
    activities: [{ title: "6.5h van HCMC → Da Lat", category: "TRANSIT" }],
  },
  "2027-09-07": {
    title: "Datanla Canyoning & Central VN Storm Radar Check",
    summary: "Check Central Vietnam storm radar — if severe typhoons hit Hoi An, fly DLI→HAN straight north!",
    activities: [
      { title: "Datanla Waterfall Canyoning (~$63–$73)", category: "HIKE", eurCost: 63 },
      { title: "WEATHER CHECKPOINT: Central VN storm radar", category: "ADMIN", operationalWarning: "Fly DLI→HAN if severe typhoon" },
    ],
  },
  "2027-09-08": {
    title: "VIP Sleeper Bus → Hoi An (+ Hai Van Pass Base)",
    summary: "3n Hoi An base replaces rushed 1n Hue (Ho Thuy Tien cleared/reopened as public park).",
    isTransitDay: true,
    activities: [{ title: "12h overnight VIP cabin bus Da Lat → Hoi An", category: "TRANSIT" }],
  },
  "2027-09-10": {
    title: "Easy Rider Motorbike over Hai Van Pass",
    summary: "Full-day Easy Rider coastal ride (40L bag sent ahead by van).",
    activities: [{ title: "Hai Van Pass Easy Rider ride", category: "HIKE" }],
  },
  "2027-09-11": {
    title: "Move to Phong Nha-Ke Bang (3d Earlier Ahead of Floods!)",
    summary: "Paradise Cave, Dark Cave (zipline + mud bath), Phong Nha River Cave & Bong Lai Valley.",
    isTransitDay: true,
    activities: [{ title: "Bus Hoi An → Phong Nha-Ke Bang", category: "TRANSIT" }],
  },
  "2027-09-13": {
    title: "Overnight Sleeper → Ninh Binh (Tam Coc / Trang An)",
    summary: "Trang An 3h bamboo rowboat caves, Hang Mua 500-step dragon ridge & Bich Dong Cave Pagoda.",
    isTransitDay: true,
    activities: [{ title: "Arrive Ninh Binh (Tam Coc / Trang An)", category: "TRANSIT" }],
  },
  "2027-09-15": {
    title: "Vietnam Mid-Autumn Festival (Tết Trung Thu) in Ninh Binh!",
    summary: "Catches glowing Mid-Autumn lanterns & festivities in Ninh Binh!",
    holidayOrClosure: "Mid-Autumn Festival (Tết Trung Thu)",
    activities: [{ title: "Mid-Autumn Festival & Trang An boat caves", category: "SIGHT" }],
  },
  "2027-09-16": {
    title: "Ninh Binh → Cat Ba Island & Lan Ha Bay",
    summary: "4.5h bus+ferry; Lan Ha Bay kayaking, bioluminescent plankton night paddle & Hospital Cave.",
    isTransitDay: true,
    activities: [{ title: "Bus + ferry Ninh Binh → Cat Ba (4.5h)", category: "TRANSIT" }],
  },
  "2027-09-18": {
    title: "Cat Ba → Hanoi Old Quarter (Pre-Loop)",
    summary: "3.5h ferry+bus; Old Quarter, Temple of Literature, Train Street, egg coffee & Bia Hoi.",
    isTransitDay: true,
    activities: [{ title: "Ferry + bus Cat Ba → Hanoi (3.5h)", category: "TRANSIT" }],
  },
  "2027-09-20": {
    title: "Ha Giang Loop 4D3N — Mon Night VIP Sleeper (N1)",
    summary: "Mon night sleeper bus (N1) + Tue–Fri 4D3N Easy Rider (3 homestays). Monitor late-Sep rain/landslide forecasts.",
    isTransitDay: true,
    activities: [{ title: "VIP sleeper bus Hanoi → Ha Giang (Night 1)", category: "TRANSIT", operationalWarning: "Easy Rider unless Cat. A + IRB 1968" }],
  },
  "2027-09-24": {
    title: "Ha Giang Return → Hanoi / Noi Bai Flight Buffer",
    summary: "Return bus drops near Noi Bai Airport ~21:30–23:00 Fri → full night's sleep before Flight #5!",
    isTransitDay: true,
    isBufferDay: true,
    activities: [{ title: "Return bus to Noi Bai Airport stay (~21:30–23:00)", category: "TRANSIT" }],
  },
  "2027-09-25": {
    title: "Flight #5 VN931 HAN → Luang Prabang (LPQ)",
    summary: "Vietnam Airlines VN931 12:40→13:50 (1h 10m direct). $40 crisp USD VOA + mandatory free LDIF arrival QR!",
    isTransitDay: true,
    activities: [{ timeSlot: "12:40", title: "Flight #5 VN931 HAN → LPQ (13:50)", category: "TRANSIT", eurCost: 145 }],
  },
  "2027-09-27": {
    title: "Nong Khiaw & Muang Ngoi (Upgraded to 2n!)",
    summary: "4–5h minivan + 10:30 AM boat up Nam Ou River Canyon to roadless Muang Ngoi.",
    isTransitDay: true,
    activities: [{ title: "Van + 10:30 AM Nam Ou boat → Nong Khiaw / Muang Ngoi", category: "TRANSIT" }],
  },
  "2027-09-29": {
    title: "Return Van → Luang Prabang (Pre-Boat Staging)",
    summary: "Prep ~400,000 LAK cash for Ban Don Slow Boat Pier; submit Laos LDIF departure & Thailand TDAC #2.",
    isTransitDay: true,
    activities: [{ title: "Afternoon van Nong Khiaw → Luang Prabang", category: "TRANSIT" }],
  },
  "2027-09-30": {
    title: "Upstream Mekong Slow Boat Day 1 → Pakbeng",
    summary: "07:30 tuk-tuk 6.1 km NE to Ban Don Slow Boat Pier (~400,000 LAK total). 8–10h upstream to Pakbeng.",
    isTransitDay: true,
    activities: [{ timeSlot: "07:30", title: "Tuk-tuk to Ban Don Pier → Slow Boat Day 1 (8–10h)", category: "TRANSIT" }],
  },
  "2027-10-01": {
    title: "Slow Boat Day 2 → Huay Xai / Chiang Khong Buffer",
    summary: "Boat docks ~16:30–18:30 (after last Chiang Rai buses). Submit LDIF departure + TDAC #2, cross Bridge #4 (06:00–22:00), sleep comfortably.",
    isTransitDay: true,
    isBufferDay: true,
    activities: [{ title: "Slow Boat Day 2 → Bridge #4 → Chiang Khong buffer night", category: "TRANSIT" }],
  },
  "2027-10-02": {
    title: "Morning Bus → Chiang Rai",
    summary: "White Temple (Wat Rong Khun), Blue Temple, Black House & Khun Korn Waterfall.",
    isTransitDay: true,
    activities: [{ title: "White Temple, Blue Temple & Black House", category: "SIGHT" }],
  },
  "2027-10-03": {
    title: "Chiang Rai → Chiang Mai → Pai (~7–8h Shared Van)",
    summary: "Pai Canyon, Tham Nam Lod Cave, Sai Ngam Hot Springs, Bamboo Bridge & open-mic guitar nights.",
    isTransitDay: true,
    activities: [{ title: "Shared van via Chiang Mai up 762 curves to Pai", category: "TRANSIT" }],
  },
  "2027-10-05": {
    title: "Pa Pae Flexible Meditation Retreat (1–2n)",
    summary: "Flexible Retreat on Hwy 1095 accepts ANY arrival day (unlike fixed-date Structured Retreats). Bring cash/Revolut/Wise — NO village ATMs.",
    activities: [{ title: "Pa Pae Flexible Retreat (Hwy 1095)", category: "RECOVERY", operationalWarning: "No ATMs in village!" }],
  },
  "2027-10-07": {
    title: "Pai → Chiang Mai",
    summary: "Old City temples, Monk's Trail, Elephant Nature Park, Doi Inthanon (Pha Dok Siew) & Bua Thong Sticky Waterfalls.",
    isTransitDay: true,
    activities: [{ title: "Van Pai → Chiang Mai (avoid Muay Thai sparring!)", category: "TRANSIT", operationalWarning: "Muay Thai sparring excluded by insurers" }],
  },
  "2027-10-10": {
    title: "Chiang Mai Sunday Walking Street",
    summary: "Sunday Walking Street market + North Gate Jazz Co-Op jams.",
    activities: [{ timeSlot: "Evening", title: "Sunday Walking Street & North Gate Jazz Co-Op", category: "SIGHT" }],
  },
  "2027-10-11": {
    title: "SRT Sleeper Train #10 South (18:20 → Ayutthaya 05:23)",
    summary: "Special Express #10 (opens T-90d, ~Jul 13). Departs Chiang Mai 18:20 → arrives Ayutthaya 05:23–05:47 AM.",
    isTransitDay: true,
    activities: [{ timeSlot: "18:20", title: "SRT Sleeper #10 Chiang Mai → Ayutthaya", category: "TRANSIT", operationalWarning: "Skip Ayutthaya if Oct flood alerts!" }],
  },
  "2027-10-12": {
    title: "Ayutthaya Morning Stop → Bangkok Finale",
    summary: "24/7 left-luggage room at Ayutthaya Station; temples open 08:00 → 1h local train into Bangkok.",
    isTransitDay: true,
    activities: [{ timeSlot: "08:00", title: "Ayutthaya ruins → 1h local train to Bangkok", category: "SIGHT" }],
  },
  "2027-10-13": {
    title: "King Bhumibol Memorial Day · Bangkok Finale",
    summary: "Final street food, laundry & packing for Flight #6 tomorrow.",
    holidayOrClosure: "King Bhumibol Memorial Day (Thailand)",
    activities: [{ title: "Final street food, laundry & 40L pack-check", category: "RECOVERY" }],
  },
  "2027-10-14": {
    title: "Fly Home: Flight #6 BKK → AMS/DUS (1-Stop ~€370)",
    summary: "Departs Thu Oct 14 — 1 day before Fri Oct 15 Ok Phansa!",
    isTransitDay: true,
    activities: [{ title: "Flight #6 BKK → AMS/DUS (1-stop ~€370)", category: "TRANSIT", eurCost: 370 }],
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
  if (iso === "2027-07-05") return MASTER_STOPS_45[0]!;
  if (iso === "2027-10-14") return MASTER_STOPS_45[MASTER_STOPS_45.length - 1]!;
  for (const s of MASTER_STOPS_45) {
    if (iso >= s.startDate && iso < s.endDate) return s;
  }
  return MASTER_STOPS_45[MASTER_STOPS_45.length - 1]!;
}

/**
 * Seeds all 102 calendar days (`Day 1: Mon Jul 5, 2027` → `Day 102: Thu Oct 14, 2027`)
 * linked cleanly and linearly to all 45 stops across 8 stages.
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
    "stage-sg-transit": "SG",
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
        title: override?.title ?? `${stop.title.replace(/^\d+[a-z]?\.\s*/, "")} — Explore`,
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
        title: override?.title ?? `${stop.title.replace(/^\d+[a-z]?\.\s*/, "")} — Explore`,
        summary: override?.summary ?? (stop.notes ?? stop.location),
        holidayOrClosure: override?.holidayOrClosure ?? null,
        isTransitDay: override?.isTransitDay ?? false,
        isBufferDay: override?.isBufferDay ?? false,
      },
    });

    await prisma.dayActivity.deleteMany({ where: { dayId: dayRow.id, isUserCreated: false } });

    const acts: DayActivitySeed[] = override?.activities ?? [
      {
        title: `Explore ${stop.title.replace(/^\d+[a-z]?\.\s*/, "")}`,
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
