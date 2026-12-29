export type CountryCode = string;

export interface CountryTheme {
  code: string;
  name: string;
  subtitle: string;
  image: string;
  barHex: string;
  dotHex: string;
  borderHex: string;
  badgeClass: string;
  dotClass: string;
  barClass: string;
  borderClass: string;
  softBgClass: string;
  textAccentClass: string;
}

export interface StopMediaMeta {
  image: string;
  alt: string;
  tagline: string;
  transitToNext?: string;
}

const FALLBACK_PALETTES: Array<Omit<CountryTheme, "code" | "name" | "subtitle" | "image">> = [
  {
    barHex: "#0D9488",
    dotHex: "#14B8A6",
    borderHex: "#14B8A6",
    badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
    dotClass: "bg-teal-500",
    barClass: "bg-teal-600",
    borderClass: "border-l-teal-500",
    softBgClass: "bg-teal-50/70",
    textAccentClass: "text-teal-800",
  },
  {
    barHex: "#E11D48",
    dotHex: "#F43F5E",
    borderHex: "#F43F5E",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-600",
    borderClass: "border-l-rose-500",
    softBgClass: "bg-rose-50/70",
    textAccentClass: "text-rose-800",
  },
  {
    barHex: "#7C3AED",
    dotHex: "#8B5CF6",
    borderHex: "#8B5CF6",
    badgeClass: "border-violet-200 bg-violet-50 text-violet-800",
    dotClass: "bg-violet-500",
    barClass: "bg-violet-600",
    borderClass: "border-l-violet-500",
    softBgClass: "bg-violet-50/70",
    textAccentClass: "text-violet-800",
  },
  {
    barHex: "#0284C7",
    dotHex: "#0EA5E9",
    borderHex: "#0EA5E9",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-600",
    borderClass: "border-l-sky-500",
    softBgClass: "bg-sky-50/70",
    textAccentClass: "text-sky-800",
  },
  {
    barHex: "#65A30D",
    dotHex: "#84CC16",
    borderHex: "#84CC16",
    badgeClass: "border-lime-200 bg-lime-50 text-lime-800",
    dotClass: "bg-lime-500",
    barClass: "bg-lime-600",
    borderClass: "border-l-lime-500",
    softBgClass: "bg-lime-50/70",
    textAccentClass: "text-lime-800",
  },
  {
    barHex: "#0891B2",
    dotHex: "#06B6D4",
    borderHex: "#06B6D4",
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-800",
    dotClass: "bg-cyan-500",
    barClass: "bg-cyan-600",
    borderClass: "border-l-cyan-500",
    softBgClass: "bg-cyan-50/70",
    textAccentClass: "text-cyan-800",
  },
];

const FALLBACK_IMAGES = [
  "/images/destinations/chiang-mai.png",
  "/images/destinations/penang-kl.png",
  "/images/destinations/singapore.png",
  "/images/destinations/java-bromo.png",
  "/images/destinations/bali-ubud.png",
  "/images/destinations/komodo-rinjani.png",
] as const;

function hashCountryCode(code: string): number {
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Unmistakable visual identity tokens (Tailwind classes + guaranteed hex fallbacks)
 * for SEA 2027 countries, plus deterministic palettes for any world country code.
 */
export const COUNTRY_THEMES: Record<"TH" | "MY" | "SG" | "ID" | "KH" | "VN" | "LA", CountryTheme> = {
  TH: {
    code: "TH",
    name: "Thailand",
    subtitle: "Temples, Khao Sok, Gulf Full Moon & Northern Mountains",
    image: "/images/destinations/bangkok.png",
    barHex: "#D97706",
    dotHex: "#F59E0B",
    borderHex: "#F59E0B",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-600",
    borderClass: "border-l-amber-500",
    softBgClass: "bg-amber-50/70",
    textAccentClass: "text-amber-800",
  },
  MY: {
    code: "MY",
    name: "Malaysia",
    subtitle: "KL Transit Hub & Optional Stopover",
    image: "/images/destinations/taman-negara.png",
    barHex: "#059669",
    dotHex: "#10B981",
    borderHex: "#10B981",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-600",
    borderClass: "border-l-emerald-500",
    softBgClass: "bg-emerald-50/70",
    textAccentClass: "text-emerald-800",
  },
  SG: {
    code: "SG",
    name: "Singapore",
    subtitle: "3-Night City Sprint, Hawkers & Gardens by the Bay",
    image: "/images/destinations/singapore.png",
    barHex: "#4F46E5",
    dotHex: "#6366F1",
    borderHex: "#6366F1",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
    dotClass: "bg-indigo-500",
    barClass: "bg-indigo-600",
    borderClass: "border-l-indigo-500",
    softBgClass: "bg-indigo-50/70",
    textAccentClass: "text-indigo-800",
  },
  ID: {
    code: "ID",
    name: "Indonesia",
    subtitle: "Java Volcanoes, Bali, Gilis, Rinjani, Komodo & Optional Flores",
    image: "/images/destinations/komodo-rinjani.png",
    barHex: "#EA580C",
    dotHex: "#F97316",
    borderHex: "#F97316",
    badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
    dotClass: "bg-orange-500",
    barClass: "bg-orange-600",
    borderClass: "border-l-orange-500",
    softBgClass: "bg-orange-50/70",
    textAccentClass: "text-orange-800",
  },
  KH: {
    code: "KH",
    name: "Cambodia",
    subtitle: "Angkor Wat Sunrise, Jungle Ruins & Phnom Penh History",
    image: "/images/activities/grand-palace.png",
    barHex: "#BE123C",
    dotHex: "#E11D48",
    borderHex: "#E11D48",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-700",
    borderClass: "border-l-rose-600",
    softBgClass: "bg-rose-50/70",
    textAccentClass: "text-rose-800",
  },
  VN: {
    code: "VN",
    name: "Vietnam",
    subtitle: "Highlands, Hai Van Pass, Phong Nha Caves, Lan Ha & Ha Giang",
    image: "/images/destinations/taman-negara.png",
    barHex: "#0F766E",
    dotHex: "#14B8A6",
    borderHex: "#14B8A6",
    badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
    dotClass: "bg-teal-500",
    barClass: "bg-teal-700",
    borderClass: "border-l-teal-600",
    softBgClass: "bg-teal-50/70",
    textAccentClass: "text-teal-800",
  },
  LA: {
    code: "LA",
    name: "Laos",
    subtitle: "Luang Prabang Waterfalls, Nong Khiaw Canyon & Mekong Slow Boat",
    image: "/images/destinations/chiang-mai.png",
    barHex: "#0284C7",
    dotHex: "#0EA5E9",
    borderHex: "#0EA5E9",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-600",
    borderClass: "border-l-sky-500",
    softBgClass: "bg-sky-50/70",
    textAccentClass: "text-sky-800",
  },
};

const STOP_MEDIA_MAP: Record<string, StopMediaMeta> = {
  "outbound-flight": {
    image: "/images/destinations/bangkok.png",
    alt: "Wat Arun spires on the Chao Phraya River at golden hour",
    tagline: "Mon Jul 5 overnight departure (beats NL & NRW school breaks)",
    transitToNext: "Open-Jaw Flight AMS/DUS → BKK + Airport Rail Link",
  },
  bangkok: {
    image: "/images/destinations/bangkok.png",
    alt: "Wat Arun temple and longtail boat on the Chao Phraya River",
    tagline: "Song Wat Road, Chinatown & Big 3 riverside temples",
    transitToNext: "SRT Sleeper Train #9 · 18:40 → ~07:00–08:40 (12–14h)",
  },
  "srt-sleeper-9": {
    image: "/images/destinations/chiang-mai.png",
    alt: "Northern Thailand misty mountain temple forest",
    tagline: "Overnight 2nd-class AC berth north to Chiang Mai",
    transitToNext: "Arrives Chiang Mai Station ~07:00–08:40",
  },
  "chiang-mai": {
    image: "/images/destinations/chiang-mai.png",
    alt: "Ancient moss-covered jungle temple in Chiang Mai",
    tagline: "Monk's Trail, ethical Elephant Nature Park & Doi Inthanon",
    transitToNext: "Arcade Terminal Minivan → Pai (3–4h)",
  },
  pai: {
    image: "/images/destinations/chiang-mai.png",
    alt: "Misty green northern Thailand hills around Pai",
    tagline: "Pai Canyon sunset, Nam Lod Cave & conditional river tubing",
    transitToNext: "Morning Minivan Pai → Chiang Mai (3–4h)",
  },
  "chiang-mai-transit": {
    image: "/images/destinations/chiang-mai.png",
    alt: "Old City Chiang Mai transit reset night",
    tagline: "Laundry reset & early sleep before 08:10 flight south",
    transitToNext: "Thai AirAsia CNX 08:10→10:00 + 12:30 Lomprayah → Thong Sala 16:30",
  },
  "koh-phangan": {
    image: "/images/destinations/thai-islands.png",
    alt: "Turquoise Gulf of Thailand cove with leaning palms",
    tagline: "Dry holy-day beaches & shifted Tue Jul 20 Full Moon Party",
    transitToNext: "11:00 Lomprayah Catamaran → Koh Tao (12:15)",
  },
  "koh-tao": {
    image: "/images/destinations/thai-islands.png",
    alt: "Crystal-clear granite boulder bay in the Gulf of Thailand",
    tagline: "Reef snorkeling, Sairee Beach & island viewpoints",
    transitToNext: "Morning Ferry + Van → Hat Yai (~9.5–10h) or +€50 Flight Bypass",
  },
  "hat-yai-transit": {
    image: "/images/destinations/penang-kl.png",
    alt: "George Town Penang heritage shophouse street",
    tagline: "Overnight rail staging near Hat Yai Junction",
    transitToNext: "SRT Shuttle #45 (07:20) / #947 (08:55) → Padang Besar → KTM → RM 2 Ferry",
  },
  penang: {
    image: "/images/destinations/penang-kl.png",
    alt: "Historic George Town heritage shophouses in warm afternoon light",
    tagline: "UNESCO street art, hawker food & 06:30 Penang Hill funicular",
    transitToNext: "Firefly FY2446 PEN 08:55→KBR 09:55 (10 kg bag FREE) + van + boat",
  },
  "perhentian-kecil": {
    image: "/images/destinations/perhentian.png",
    alt: "Turquoise lagoon and white sand beach on Perhentian Kecil",
    tagline: "3-day PADI Open Water Diver course & Long Beach reefs",
    transitToNext: "08:00 Boat + 09:30 NKS/Han Shuttle (16:00 Jerantut ATM Stop!)",
  },
  "taman-negara": {
    image: "/images/destinations/taman-negara.png",
    alt: "Ancient rainforest river and wooden canopy walkway in Taman Negara",
    tagline: "701m Canopy Walkway (Sat), Night Walk & Tembeling rapids",
    transitToNext: "10:00 NKS Shuttle → Tanah Rata (15:30)",
  },
  "cameron-highlands": {
    image: "/images/destinations/taman-negara.png",
    alt: "Cool emerald highlands forest and tea slopes",
    tagline: "16–23°C tea plantations & highland trails (alcohol-free stay)",
    transitToNext: "08:30 / 10:45 Coach Tanah Rata → KL TBS (~4.5h)",
  },
  "kuala-lumpur": {
    image: "/images/destinations/penang-kl.png",
    alt: "Malaysian cultural capital and street food district",
    tagline: "Batu Caves, Brickfields banana-leaf & Petronas / KLCC",
    transitToNext: "Hourly Coach KL TBS → Melaka Sentral (2h 15m)",
  },
  malacca: {
    image: "/images/destinations/penang-kl.png",
    alt: "Heritage shophouses and riverfront in Malacca",
    tagline: "Jonker Street Night Market & Maulidur Rasul rest buffer",
    transitToNext: "08:30 / 09:30 Coach Melaka → Singapore (~3.5–4.5h incl. border)",
  },
  singapore: {
    image: "/images/destinations/singapore.png",
    alt: "Singapore Gardens by the Bay Supertrees and Marina Bay at twilight",
    tagline: "Midweek hawkers, Flower Dome + Cloud Forest & Garden Rhapsody",
    transitToNext: "Scoot TR248 SIN 08:00→YIA 09:30 (10 kg FREE) + 36m Airport Train",
  },
  yogyakarta: {
    image: "/images/destinations/java-bromo.png",
    alt: "Sunrise over volcanic peaks in Java Indonesia",
    tagline: "Borobudur structure climb, Prambanan & Sultan's Palace",
    transitToNext: "Mon KAI Logawa (09:03→16:50) or Sri Tanjung + Cemoro Lawang van",
  },
  "cemoro-lawang-bromo": {
    image: "/images/destinations/java-bromo.png",
    alt: "Golden sunrise over Mount Bromo caldera and Sea of Sand",
    tagline: "03:00 DIY walk to King Kong Hill overlooking Mount Bromo",
    transitToNext: "Morning Van → Probolinggo + 15:40 Sri Tanjung #278 → Banyuwangi 19:34",
  },
  "banyuwangi-ijen": {
    image: "/images/destinations/java-bromo.png",
    alt: "East Java volcanic ridge at dawn",
    tagline: "00:30 Kawah Ijen Midnight Blue Fire + afternoon sleep recovery",
    transitToNext: "Ketapang → Gilimanuk Ferry (+1h WITA) + 4h Shuttle → Canggu",
  },
  "bali-canggu-uluwatu": {
    image: "/images/destinations/bali-ubud.png",
    alt: "Lush tropical palms and surf coast in Bali",
    tagline: "Batu Bolong surf lessons, beach clubs & Uluwatu cliff sunsets",
    transitToNext: "Shuttle / Grab Uluwatu → Ubud (~1–2h)",
  },
  "bali-ubud": {
    image: "/images/destinations/bali-ubud.png",
    alt: "Emerald terraced rice paddies and palms in Ubud Bali",
    tagline: "Campuhan Ridge, Tirta Empul water temple & Puri Garden yoga",
    transitToNext: "Shuttle → Sanur + 30–45m Fast Boat → Nusa Penida",
  },
  "nusa-penida": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Dramatic island cliffs overlooking turquoise bays",
    tagline: "Shared-driver cliff viewpoints & manta reef snorkeling",
    transitToNext: "08:30 Bali Eka Jaya DIRECT Fast Ferry → Gili Trawangan (11:05)",
  },
  "gili-trawangan": {
    image: "/images/destinations/thai-islands.png",
    alt: "Car-free turquoise island beach and coral lagoon",
    tagline: "Car-free island cycling, reef snorkels & sunset beaches",
    transitToNext: "Morning Boat → Bangsal + 2h Transfer → Sembalun/Senaru",
  },
  "mount-rinjani": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Volcanic crater rim and caldera ridges in Lombok",
    tagline: "3D2N trek to 3,726m summit & Segara Anak Crater Lake",
    transitToNext: "Senaru/Torean Descent → Transfer to Kuta Lombok",
  },
  "kuta-lombok": {
    image: "/images/destinations/perhentian.png",
    alt: "Sunny South Lombok bay and white sand beach",
    tagline: "Post-trek recovery, massage & packing dry bag for 4 days at sea",
    transitToNext: "~08:00 Wanua Pickup → East Lombok Port",
  },
  "komodo-liveaboard": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Padar Island bays with wooden phinisi liveaboard boat",
    tagline: "4D3N Lombok → Flores: whale sharks, Komodo dragons & Padar",
    transitToNext: "Docks Labuan Bajo Harbour Fri 15:00–17:00",
  },
  "labuan-bajo": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Labuan Bajo harbour islands at sunset",
    tagline: "Land-legs recovery + dedicated 24h weather/sea buffer day",
    transitToNext: "Direct Flight LBJ → DPS (1h 10m)",
  },
  "bali-farewell": {
    image: "/images/destinations/bali-ubud.png",
    alt: "Warm Balinese coastal palms before departure",
    tagline: "Final beach session, massage, souvenirs & laundry",
    transitToNext: "Evening Open-Jaw Flight DPS → AMS / DUS",
  },
  "return-flight": {
    image: "/images/destinations/bali-ubud.png",
    alt: "Evening departure home to the Netherlands",
    tagline: "Evening return flight → land Netherlands",
  },
  kanchanaburi: {
    image: "/images/destinations/taman-negara.png",
    alt: "Jungle river and emerald waterfalls in Kanchanaburi",
    tagline: "Erawan 7-Tier Waterfalls, River Kwai & Death Railway",
    transitToNext: "Transfer to Nakhon Pathom → SRT Overnight Sleeper South (~10h)",
  },
  "khao-sok": {
    image: "/images/destinations/taman-negara.png",
    alt: "Karst limestone cliffs rising from Cheow Lan Lake",
    tagline: "2D1N Cheow Lan Lake floating bungalows & Coral Cave",
    transitToNext: "Minivan → Donsak Pier + Lomprayah Catamaran → Koh Tao (~5–6h)",
  },
  "tumpak-sewu": {
    image: "/images/destinations/java-bromo.png",
    alt: "Dramatic waterfall canyon beneath Mount Semeru",
    tagline: "120m horseshoe curtain of waterfalls under Mt. Semeru",
    transitToNext: "3.5–4h mountain van → Cemoro Lawang (Mount Bromo)",
  },
  "mount-bromo": {
    image: "/images/destinations/java-bromo.png",
    alt: "Golden sunrise over Mount Bromo caldera",
    tagline: "03:00 DIY walk to King Kong Hill sunrise",
    transitToNext: "Van → Probolinggo + 15:40 KAI Sri Tanjung → Banyuwangi Kota",
  },
  "kawah-ijen": {
    image: "/images/destinations/java-bromo.png",
    alt: "East Java volcanic ridge at dawn",
    tagline: "Sat Jul 31 00:30 midnight Blue Fire trek (clear of Aug 6 closure!)",
    transitToNext: "Ketapang → Gilimanuk Ferry (+1h WITA) + 4h shuttle → Canggu",
  },
  "canggu-uluwatu": {
    image: "/images/destinations/bali-ubud.png",
    alt: "South Bali coast and cliffside temple views",
    tagline: "Beginner surf, Tanah Lot, Bukit cliffs & Uluwatu Kecak",
    transitToNext: "1.5h Grab/driver → Ubud",
  },
  ubud: {
    image: "/images/destinations/bali-ubud.png",
    alt: "Emerald rice terraces in Ubud Bali",
    tagline: "Campuhan Ridge, Tirta Empul, Tukad Cepung & Monkey Forest",
    transitToNext: "1.5h scenic drive → Sidemen Valley",
  },
  sidemen: {
    image: "/images/destinations/bali-ubud.png",
    alt: "Quiet rice valley beneath Mount Agung",
    tagline: "Gembleng infinity pools, Tenganan Bali Aga & Galungan (Aug 11!)",
    transitToNext: "1.5h drive via Tirta Gangga → Amed",
  },
  amed: {
    image: "/images/destinations/perhentian.png",
    alt: "East Bali volcanic bay and clear reef water",
    tagline: "Lahangan Sweet sunrise & WWII USAT Liberty Shipwreck snorkel",
    transitToNext: "1.5h drive → Padang Bai → 40m Eka Jaya fast boat → Nusa Penida",
  },
  "overland-flores": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Misty Flores mountain villages and volcanic lakes",
    tagline: "OPTIONAL 6n: Spiderweb rice fields, Wae Rebo, Bena & Kelimutu",
    transitToNext: "Return to Labuan Bajo → Sat Sep 4 Flight #4 LBJ→KUL→SAI",
  },
  "siem-reap": {
    image: "/images/activities/grand-palace.png",
    alt: "Ancient temple spires rising above the jungle at sunrise",
    tagline: "3-day Angkor Pass ($62): Angkor Wat, Bayon, Ta Prohm & Beng Mealea",
    transitToNext: "5.5h Giant Ibis bus → Phnom Penh",
  },
  "phnom-penh": {
    image: "/images/activities/grand-palace.png",
    alt: "Royal palace roofs along the riverside",
    tagline: "Royal Palace, Tuol Sleng (S-21) & Choeung Ek Killing Fields",
    transitToNext: "6–7h cross-border Giant Ibis bus via Bavet/Moc Bai → HCMC",
  },
  "ho-chi-minh-city": {
    image: "/images/activities/street-food-market.png",
    alt: "Vibrant evening street food and city lights",
    tagline: "War Remnants Museum, Cu Chi Tunnels & apartment cafés",
    transitToNext: "6.5h limousine van → Da Lat",
  },
  "da-lat": {
    image: "/images/destinations/chiang-mai.png",
    alt: "Cool pine highlands and misty waterfalls",
    tagline: "Datanla canyoning · Central Vietnam TYPHOON CHECKPOINT (or fly DLI→HAN)",
    transitToNext: "12h overnight VIP cabin sleeper bus → Hoi An",
  },
  "hoi-an": {
    image: "/images/activities/street-food-market.png",
    alt: "Warm lantern-lit riverside ancient town",
    tagline: "UNESCO silk-lantern Ancient Town, tailoring & My Son Sanctuary",
    transitToNext: "Motorbike / Easy Rider over Hai Van Pass → Hue (bag by van)",
  },
  hue: {
    image: "/images/activities/grand-palace.png",
    alt: "Historic imperial citadel walls and gates",
    tagline: "Imperial Citadel, royal tombs & abandoned dragon waterpark",
    transitToNext: "4h morning bus → Phong Nha-Ke Bang",
  },
  "phong-nha": {
    image: "/images/destinations/taman-negara.png",
    alt: "Jungle rivers and massive limestone karst caverns",
    tagline: "Paradise Cave, Dark Cave mud bath & Bong Lai Valley",
    transitToNext: "8–9h overnight sleeper bus → Ninh Binh",
  },
  "ninh-binh": {
    image: "/images/destinations/taman-negara.png",
    alt: "Emerald river winding between steep limestone peaks",
    tagline: "Trang An bamboo rowboat, Hang Mua ridge & Bich Dong cycling",
    transitToNext: "4.5h bus+ferry → Cat Ba Island",
  },
  "cat-ba-lan-ha": {
    image: "/images/destinations/komodo-rinjani.png",
    alt: "Limestone islets across calm emerald bay waters",
    tagline: "Lan Ha Bay kayaking & bioluminescent plankton night paddle",
    transitToNext: "3.5h ferry+bus → Hanoi Old Quarter",
  },
  hanoi: {
    image: "/images/activities/street-food-market.png",
    alt: "Bustling Old Quarter evening streets and cafés",
    tagline: "Old Quarter, Train Street, egg coffee & Bia Hoi corner",
    transitToNext: "6.5h VIP cabin bus → Ha Giang City",
  },
  "ha-giang-loop": {
    image: "/images/destinations/java-bromo.png",
    alt: "Golden autumn mountain passes above deep canyons",
    tagline: "4D3N Motorbike / Easy Rider: Ma Pi Leng Pass & Tu San Canyon",
    transitToNext: "Return bus to HAN airport → Wed Sep 29 Flight #5 HAN→LPQ",
  },
  "luang-prabang": {
    image: "/images/destinations/chiang-mai.png",
    alt: "Golden Lao temples and waterfall pools",
    tagline: "Kuang Si Falls, Tak Bat alms, Pak Ou Caves & Night Market",
    transitToNext: "Sun Oct 3 2-Day Mekong Slow Boat → Pakbeng",
  },
  "nong-khiaw": {
    image: "/images/destinations/taman-negara.png",
    alt: "High-walled limestone river canyon in northern Laos",
    tagline: "Nam Ou River canyon, roadless Muang Ngoi & Pha Daeng sunrise",
    transitToNext: "Return minivan → Luang Prabang (Oct 2 pm)",
  },
  "pakbeng-slow-boat": {
    image: "/images/activities/sleeper-train.png",
    alt: "Scenic slow wooden riverboat journey down the Mekong",
    tagline: "2-day Mekong Slow Boat (~$20–$30 at pier) → Huay Xai border",
    transitToNext: "Friendship Bridge #4 → 2h bus → Chiang Rai",
  },
  "chiang-rai": {
    image: "/images/activities/grand-palace.png",
    alt: "Ornate northern Thai temple architecture",
    tagline: "White Temple, Blue Temple, Black House & Khun Korn Falls",
    transitToNext: "GreenBus → Chiang Mai + Prempracha minivan up 762 curves → Pai",
  },
  "ayutthaya-bangkok": {
    image: "/images/destinations/bangkok.png",
    alt: "Ancient Siam temple ruins and Chao Phraya skyline",
    tagline: "06:00 Ayutthaya ruins stop → 1h train → Bangkok Finale & Flight #6",
    transitToNext: "Thu Oct 14 Flight #6 BKK → AMS/DUS",
  },
};

/**
 * Resolves destination photo, alt text, tagline, and transit connector for any ItineraryStop slug,
 * honoring optional custom `imageUrl` on user-created or AI-imported stops.
 */
export function getStopMedia(
  stopSlug: string,
  countryCode: string,
  customImageUrl?: string | null,
): StopMediaMeta {
  const direct = STOP_MEDIA_MAP[stopSlug];
  if (direct) {
    return customImageUrl ? { ...direct, image: customImageUrl } : direct;
  }

  const theme = getCountryTheme(countryCode);
  return {
    image: customImageUrl || theme.image,
    alt: `${theme.name} destination view`,
    tagline: theme.subtitle,
  };
}

/**
 * Gets country theme tokens for SEA 2027 or deterministically generates a vivid theme
 * for any arbitrary ISO country code (e.g., JP, VN, PE, IS, IT).
 */
export function getCountryTheme(
  countryCode: string | null | undefined,
  countryName?: string,
): CountryTheme {
  const upper = (countryCode ?? "TH").trim().toUpperCase();
  if (
    upper === "TH" ||
    upper === "MY" ||
    upper === "SG" ||
    upper === "ID" ||
    upper === "KH" ||
    upper === "VN" ||
    upper === "LA"
  ) {
    return COUNTRY_THEMES[upper];
  }

  const idx = hashCountryCode(upper) % FALLBACK_PALETTES.length;
  const palette = FALLBACK_PALETTES[idx] ?? FALLBACK_PALETTES[0]!;
  const fallbackImg = FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length] ?? FALLBACK_IMAGES[0];
  return {
    code: upper,
    name: countryName || upper,
    subtitle: `${countryName || upper} stage`,
    image: fallbackImg,
    ...palette,
  };
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO date (`YYYY-MM-DD`) into human-readable `"Jul 6"` format.
 */
export function formatHumanDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const month = SHORT_MONTHS[monthIdx];
  if (!month || !Number.isFinite(day)) return isoDate;
  return `${month} ${day}`;
}

/**
 * Formats an ISO date (`YYYY-MM-DD`) into `"Jul 6, 2027"`.
 */
export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${formatHumanDate(isoDate)}, ${parts[0]}`;
}

/**
 * Formats a start/end ISO date pair into `"Jul 6 – Jul 9"`.
 */
export function formatHumanRange(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatHumanDate(startDate);
  return `${formatHumanDate(startDate)} – ${formatHumanDate(endDate)}`;
}
