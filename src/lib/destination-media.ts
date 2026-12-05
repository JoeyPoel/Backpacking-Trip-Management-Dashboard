export type CountryCode = "TH" | "MY" | "SG" | "ID";

export interface CountryTheme {
  code: CountryCode;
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

/**
 * Unmistakable visual identity tokens (Tailwind classes + guaranteed hex fallbacks)
 * for each of the 4 countries in the itinerary.
 */
export const COUNTRY_THEMES: Record<CountryCode, CountryTheme> = {
  TH: {
    code: "TH",
    name: "Thailand",
    subtitle: "Temples, Northern Green Season & Gulf Full Moon",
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
    subtitle: "UNESCO Heritage, East Coast Reefs & Ancient Rainforest",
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
    subtitle: "Midweek Post-National Day Urban Sprint",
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
    subtitle: "Javanese Temples, Active Volcanoes, Bali, Rinjani & Komodo",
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
    alt: "Evening departure from Bali home to the Netherlands",
    tagline: "Tue Sep 21 cheapest return window → land NL Wed Sep 22",
  },
};

/**
 * Resolves destination photo, alt text, tagline, and transit connector for any ItineraryStop slug.
 */
export function getStopMedia(stopSlug: string, countryCode: string): StopMediaMeta {
  const direct = STOP_MEDIA_MAP[stopSlug];
  if (direct) return direct;

  const theme = COUNTRY_THEMES[(countryCode as CountryCode) ?? "TH"] ?? COUNTRY_THEMES.TH;
  return {
    image: theme.image,
    alt: `${theme.name} destination view`,
    tagline: theme.subtitle,
  };
}

/**
 * Safely gets country theme tokens, defaulting to Thailand if an unknown code appears.
 */
export function getCountryTheme(countryCode: string | null | undefined): CountryTheme {
  if (countryCode && countryCode in COUNTRY_THEMES) {
    return COUNTRY_THEMES[countryCode as CountryCode];
  }
  return COUNTRY_THEMES.TH;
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
