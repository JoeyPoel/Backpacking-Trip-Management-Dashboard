export type MapLayerKeyValue =
  | "MAIN_STOPS"
  | "TRANSPORT_LINES"
  | "DEPARTURE_HUBS"
  | "TEMPLES_CULTURE"
  | "CAVES_NATURE"
  | "OFF_ROUTE_DETOURS"
  | "EXTRA_SLEEPS"
  | "EXTRA_FEARS"
  | "EXTRA_OCEAN"
  | "EXTRA_CULTURE";

export type PinPriceTierValue =
  | "NONE"
  | "FREE_CHEAP"
  | "MODERATE"
  | "MID_HIGH"
  | "PRICEY"
  | "SPLURGE";

export type MapRouteModeValue = "FLIGHT" | "BOAT" | "TRAIN" | "BUS" | "MOTO";

export interface ParsedKmlPin {
  slug: string;
  orderIndex: number;
  layer: MapLayerKeyValue;
  name: string;
  description: string;
  lat: number;
  lng: number;
  countryCode: string | null;
  styleKey: string;
  imageUrl: string | null;
  priceTier: PinPriceTierValue;
  priceLabel: string | null;
  estimatedEur: number | null;
  isOffRoute: boolean;
  isOptional: boolean;
}

export interface ParsedKmlRouteLeg {
  slug: string;
  orderIndex: number;
  name: string;
  description: string;
  mode: MapRouteModeValue;
  colorHex: string;
  width: number;
  coordinates: Array<[number, number]>;
}

export interface ParsedKmlFolder {
  name: string;
  layer: MapLayerKeyValue;
  pinCount: number;
  lineCount: number;
}

export interface ParsedKmlDocument {
  folders: ParsedKmlFolder[];
  pins: ParsedKmlPin[];
  routeLegs: ParsedKmlRouteLeg[];
}

export const MAP_LAYER_META: Record<
  MapLayerKeyValue,
  { label: string; shortLabel: string; colorHex: string; emoji: string; isExtra: boolean }
> = {
  MAIN_STOPS: {
    label: "01. Main Route Stops",
    shortLabel: "Main Stops",
    colorHex: "#D97706",
    emoji: "📍",
    isExtra: false,
  },
  TRANSPORT_LINES: {
    label: "02. Transport Lines",
    shortLabel: "Routes",
    colorHex: "#2563EB",
    emoji: "🧭",
    isExtra: false,
  },
  DEPARTURE_HUBS: {
    label: "03. Departure Hubs",
    shortLabel: "Hubs",
    colorHex: "#475569",
    emoji: "🚉",
    isExtra: false,
  },
  TEMPLES_CULTURE: {
    label: "04. Temples & Culture",
    shortLabel: "Temples",
    colorHex: "#B45309",
    emoji: "⛩️",
    isExtra: false,
  },
  CAVES_NATURE: {
    label: "05. Caves, Volcanoes & Nature",
    shortLabel: "Nature",
    colorHex: "#059669",
    emoji: "🌋",
    isExtra: false,
  },
  OFF_ROUTE_DETOURS: {
    label: "06. Off-Route Detours",
    shortLabel: "Detours",
    colorHex: "#7C3AED",
    emoji: "🔀",
    isExtra: false,
  },
  EXTRA_SLEEPS: {
    label: "07. Unforgettable Sleeps",
    shortLabel: "Sleeps",
    colorHex: "#0F766E",
    emoji: "⛺",
    isExtra: true,
  },
  EXTRA_FEARS: {
    label: "08. Conquer Fears (Jumps/Bungee)",
    shortLabel: "Fears",
    colorHex: "#E11D48",
    emoji: "🪂",
    isExtra: true,
  },
  EXTRA_OCEAN: {
    label: "09. Wild Ocean Encounters",
    shortLabel: "Ocean",
    colorHex: "#0284C7",
    emoji: "🦈",
    isExtra: true,
  },
  EXTRA_CULTURE: {
    label: "10. Retreats, Cooking & Guitar",
    shortLabel: "Retreats/Guitar",
    colorHex: "#9333EA",
    emoji: "🎸",
    isExtra: true,
  },
};

export const PRICE_TIER_META: Record<
  PinPriceTierValue,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  NONE: { label: "Standard / Route", shortLabel: "Route", badgeClass: "border-stone-400 bg-stone-200 text-stone-900" },
  FREE_CHEAP: { label: "🆓 / 💸 Free–€15", shortLabel: "Free–€15", badgeClass: "border-emerald-800 bg-emerald-700 text-white" },
  MODERATE: { label: "💵 €16–€60", shortLabel: "€16–€60", badgeClass: "border-sky-800 bg-sky-700 text-white" },
  MID_HIGH: { label: "⚠️💰 €61–€150", shortLabel: "€61–€150", badgeClass: "border-amber-600 bg-amber-400 text-stone-950" },
  PRICEY: { label: "❗💰💰 €151–€250", shortLabel: "€151–€250", badgeClass: "border-orange-800 bg-orange-600 text-white" },
  SPLURGE: { label: "❗💰💰💰 €250+", shortLabel: "€250+", badgeClass: "border-rose-800 bg-rose-600 text-white" },
};

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function getTagText(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i");
  const match = re.exec(xml);
  return match?.[1] ? decodeXmlEntities(match[1]) : "";
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\x00-\x7F]/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Converts KML `aabbggrr` hex string into standard CSS `#rrggbb`.
 */
export function kmlColorToHex(kmlColor: string, fallback = "#2563EB"): string {
  const clean = kmlColor.trim().replace(/^#/, "");
  if (clean.length === 8) {
    const bb = clean.slice(2, 4);
    const gg = clean.slice(4, 6);
    const rr = clean.slice(6, 8);
    return `#${rr}${gg}${bb}`.toLowerCase();
  }
  if (clean.length === 6) {
    return `#${clean}`.toLowerCase();
  }
  return fallback;
}

function mapFolderToLayer(folderName: string): MapLayerKeyValue {
  const n = folderName.toLowerCase();
  if (n.startsWith("01.") || n.startsWith("1.") || n.includes("route stop") || n.includes("main route")) {
    return "MAIN_STOPS";
  }
  if (n.includes("hub") || n.startsWith("03.")) return "DEPARTURE_HUBS";
  if (n.includes("transit line") || n.includes("transport line") || n.startsWith("02.")) {
    return "TRANSPORT_LINES";
  }
  if (n.startsWith("04.") || n.startsWith("4.") || n.includes("headline") || n.includes("temple")) {
    return "TEMPLES_CULTURE";
  }
  if (n.startsWith("05.") || n.includes("cave") || n.includes("volcano")) return "CAVES_NATURE";
  if (n.startsWith("06.") || n.includes("detour")) return "OFF_ROUTE_DETOURS";
  if (n.startsWith("07.") || n.includes("unforgettable sleep")) return "EXTRA_SLEEPS";
  if (n.startsWith("08.") || n.includes("conquer fear") || n.includes("bungee")) return "EXTRA_FEARS";
  if (n.startsWith("09.") || n.includes("ocean")) return "EXTRA_OCEAN";
  return "EXTRA_CULTURE";
}

function inferRouteMode(styleKey: string, name: string): MapRouteModeValue {
  const s = `${styleKey} ${name}`.toLowerCase();
  if (s.includes("flight")) return "FLIGHT";
  if (
    s.includes("boat") ||
    s.includes("ferry") ||
    s.includes("liveaboard") ||
    s.includes("catamaran") ||
    s.includes("river") ||
    s.includes("sea")
  ) {
    return "BOAT";
  }
  if (s.includes("train") || s.includes("rail") || s.includes("srt") || s.includes("kai")) {
    return "TRAIN";
  }
  if (s.includes("moto") || s.includes("motorbike") || s.includes("ha giang") || s.includes("hai van")) {
    return "MOTO";
  }
  return "BUS";
}

function inferPriceTier(name: string, description: string): PinPriceTierValue {
  const text = `${name} ${description}`;
  if (text.includes("💰💰💰")) return "SPLURGE";
  if (text.includes("💰💰")) return "PRICEY";
  if (text.includes("⚠️💰")) return "MID_HIGH";
  if (text.includes("💵")) return "MODERATE";
  if (text.includes("🆓") || text.includes("💸")) return "FREE_CHEAP";
  return "NONE";
}

function extractPriceLabel(name: string): string | null {
  const bracket = /\[([^\]]*€[^\]]*|[^\]]*FREE[^\]]*)\]/i.exec(name);
  if (bracket?.[1]) return bracket[1].trim();
  return null;
}

function extractEstimatedEur(name: string, description: string): number | null {
  const source = `${name} ${description}`;
  if (/\bFREE\b/i.test(name) && !/€\d+/.test(name)) return 0;
  const rangeOrSingle = /€\s*(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*€?\s*(\d+(?:[.,]\d+)?))?/.exec(source);
  if (!rangeOrSingle || !rangeOrSingle[1]) return null;
  const low = Number(rangeOrSingle[1].replace(",", "."));
  const high = rangeOrSingle[2] ? Number(rangeOrSingle[2].replace(",", ".")) : low;
  if (Number.isNaN(low) || Number.isNaN(high)) return null;
  return Math.round(((low + high) / 2) * 100) / 100;
}

function inferCountryCode(name: string, description: string, lat: number, lng: number): string | null {
  const bracket = /\[(TH|SG|ID|KH|VN|LA|MY)\]/i.exec(name);
  if (bracket?.[1]) return bracket[1].toUpperCase();

  const text = `${name} ${description}`.toLowerCase();
  if (text.includes("singapore") || text.includes("changi") || text.includes("sentosa") || text.includes("pulau ubin")) {
    return "SG";
  }
  if (text.includes("kuala lumpur") || text.includes("batu caves") || text.includes("jalan alor") || text.includes("(kl)")) {
    return "MY";
  }
  if (
    text.includes("cambodia") ||
    text.includes("siem reap") ||
    text.includes("angkor") ||
    text.includes("phnom penh") ||
    text.includes("battambang") ||
    text.includes("kampot") ||
    text.includes("koh rong") ||
    text.includes("koh ker") ||
    text.includes("kulen") ||
    text.includes("beng mealea") ||
    text.includes("bavet") ||
    text.includes("moc bai")
  ) {
    return "KH";
  }
  if (
    text.includes("vietnam") ||
    text.includes("hanoi") ||
    text.includes("noi bai") ||
    text.includes("ho chi minh") ||
    text.includes("saigon") ||
    text.includes("da lat") ||
    text.includes("hoi an") ||
    text.includes("hue") ||
    text.includes("phong nha") ||
    text.includes("ninh binh") ||
    text.includes("cat ba") ||
    text.includes("lan ha") ||
    text.includes("ha giang") ||
    text.includes("cao bang") ||
    text.includes("sapa") ||
    text.includes("ban gioc") ||
    text.includes("oxalis") ||
    text.includes("hang en") ||
    text.includes("tu lan") ||
    text.includes("da nang") ||
    text.includes("hai van") ||
    text.includes("ba be") ||
    text.includes("pu luong") ||
    text.includes("mai chau") ||
    text.includes("mui ne") ||
    text.includes("mekong delta") ||
    text.includes("ta xua") ||
    text.includes("bach ma")
  ) {
    return "VN";
  }
  if (
    text.includes("laos") ||
    text.includes("luang prabang") ||
    text.includes("ban don") ||
    text.includes("nong khiaw") ||
    text.includes("muang ngoi") ||
    text.includes("pakbeng") ||
    text.includes("huay xai") ||
    text.includes("gibbon") ||
    text.includes("vang vieng") ||
    text.includes("kong lor") ||
    text.includes("plain of jars") ||
    text.includes("luang namtha") ||
    text.includes("4,000 islands") ||
    text.includes("bolaven")
  ) {
    return "LA";
  }
  if (
    text.includes("indonesia") ||
    text.includes("java") ||
    text.includes("yogyakarta") ||
    text.includes("borobudur") ||
    text.includes("prambanan") ||
    text.includes("jomblang") ||
    text.includes("tumpak sewu") ||
    text.includes("pronojiwo") ||
    text.includes("bromo") ||
    text.includes("ijen") ||
    text.includes("banyuwangi") ||
    text.includes("bali") ||
    text.includes("canggu") ||
    text.includes("uluwatu") ||
    text.includes("ubud") ||
    text.includes("sidemen") ||
    text.includes("amed") ||
    text.includes("tulamben") ||
    text.includes("nusa penida") ||
    text.includes("ceningan") ||
    text.includes("lembongan") ||
    text.includes("gili") ||
    text.includes("lombok") ||
    text.includes("senggigi") ||
    text.includes("bangsal") ||
    text.includes("kayangan") ||
    text.includes("rinjani") ||
    text.includes("komodo") ||
    text.includes("labuan bajo") ||
    text.includes("flores") ||
    text.includes("aling-aling") ||
    text.includes("madakaripura") ||
    text.includes("dieng") ||
    text.includes("baluran") ||
    text.includes("jodipan") ||
    text.includes("munduk") ||
    text.includes("sekumpul") ||
    text.includes("jatiluwih") ||
    text.includes("batur") ||
    text.includes("menjangan") ||
    text.includes("tiu kelep") ||
    text.includes("tetebatu") ||
    text.includes("padar") ||
    text.includes("saleh bay")
  ) {
    return "ID";
  }
  if (
    text.includes("thailand") ||
    text.includes("bangkok") ||
    text.includes("krung thep aphiwat") ||
    text.includes("kanchanaburi") ||
    text.includes("khao sok") ||
    text.includes("ratchaprapha") ||
    text.includes("pakarang") ||
    text.includes("koh tao") ||
    text.includes("koh phangan") ||
    text.includes("samui") ||
    text.includes("krabi") ||
    text.includes("krabi town") ||
    text.includes("phang nga") ||
    text.includes("khao lak") ||
    text.includes("samet nangshe") ||
    text.includes("tham phung chang") ||
    text.includes("hong by starlight") ||
    text.includes("memories beach") ||
    text.includes("ao luk") ||
    text.includes("bor thor") ||
    text.includes("ao nang") ||
    text.includes("nopparat thara") ||
    text.includes("nong thale") ||
    text.includes("ngon nak") ||
    text.includes("dragon's crest") ||
    text.includes("emerald pool") ||
    text.includes("khlong thom") ||
    text.includes("tonsai") ||
    text.includes("phi phi") ||
    text.includes("maya bay") ||
    text.includes("ko lanta") ||
    text.includes("koh lanta") ||
    text.includes("kbv") ||
    text.includes("chiang rai") ||
    text.includes("chiang khong") ||
    text.includes("friendship bridge") ||
    text.includes("chiang mai") ||
    text.includes("pai") ||
    text.includes("ayutthaya") ||
    text.includes("ang thong") ||
    text.includes("sukhothai") ||
    text.includes("railay") ||
    text.includes("sangkhlaburi") ||
    text.includes("pa pae") ||
    text.includes("donsak") ||
    text.includes("surat thani") ||
    text.includes("phunphin") ||
    text.includes("nakhon pathom")
  ) {
    return "TH";
  }

  // Fallback by rough bounding boxes
  if (lat < 0) return "ID";
  if (lat >= 1.1 && lat <= 1.5 && lng >= 103.5 && lng <= 104.2) return "SG";
  if (lat >= 10 && lat <= 14.5 && lng >= 102.3 && lng <= 107.6 && lat < 14.3) return "KH";
  if (lng >= 104.5 && lat >= 8.5) return "VN";
  if (lat >= 17.5 && lng >= 100.3 && lng <= 105.0) return "LA";
  return "TH";
}

function parseCoordinatePair(raw: string): [number, number] | null {
  const parts = raw.trim().split(",");
  if (parts.length < 2) return null;
  const lng = Number(parts[0]);
  const lat = Number(parts[1]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return [lat, lng];
}

/**
 * Pure zero-dependency TypeScript parser for `SEA-2027-Solo-Complete-All-In-One.kml`.
 * Extracts styles, 10 folders, Point placemarks (`MapPin`), and LineString legs (`MapRouteLeg`).
 */
export function parseKmlContent(kmlXml: string): ParsedKmlDocument {
  const styleColors = new Map<string, { colorHex: string; width: number }>();
  const styleRegex = /<Style\s+id="([^"]+)">([\s\S]*?)<\/Style>/gi;
  let styleMatch: RegExpExecArray | null = styleRegex.exec(kmlXml);
  while (styleMatch !== null) {
    const id = styleMatch[1] ?? "";
    const body = styleMatch[2] ?? "";
    const lineStyle = /<LineStyle>([\s\S]*?)<\/LineStyle>/i.exec(body)?.[1] ?? "";
    if (lineStyle) {
      const rawColor = getTagText(lineStyle, "color");
      const rawWidth = Number(getTagText(lineStyle, "width")) || 3;
      styleColors.set(id, { colorHex: kmlColorToHex(rawColor), width: rawWidth });
    }
    styleMatch = styleRegex.exec(kmlXml);
  }

  const folders: ParsedKmlFolder[] = [];
  const pins: ParsedKmlPin[] = [];
  const routeLegs: ParsedKmlRouteLeg[] = [];
  const seenPinSlugs = new Set<string>();
  const seenRouteSlugs = new Set<string>();

  let pinOrder = 0;
  let routeOrder = 0;

  const folderRegex = /<Folder>([\s\S]*?)<\/Folder>/gi;
  let folderMatch: RegExpExecArray | null = folderRegex.exec(kmlXml);
  while (folderMatch !== null) {
    const folderBody = folderMatch[1] ?? "";
    const folderName = getTagText(folderBody, "name");
    const layer = mapFolderToLayer(folderName);
    let pinCount = 0;
    let lineCount = 0;

    const pmRegex = /<Placemark>([\s\S]*?)<\/Placemark>/gi;
    let pmMatch: RegExpExecArray | null = pmRegex.exec(folderBody);
    while (pmMatch !== null) {
      const pmBody = pmMatch[1] ?? "";
      const name = getTagText(pmBody, "name");
      const rawDescription = getTagText(pmBody, "description");
      const gxMediaMatch = /<Data\s+name="gx_media_links">\s*<value>([\s\S]*?)<\/value>\s*<\/Data>/i.exec(
        pmBody,
      );
      const descImgMatch = /<img[^>]+src="([^"]+)"/i.exec(rawDescription);
      const rawImageUrl = gxMediaMatch?.[1]
        ? decodeXmlEntities(gxMediaMatch[1])
        : (descImgMatch?.[1] ? decodeXmlEntities(descImgMatch[1]) : "");
      const cleanImageUrl = rawImageUrl.startsWith("https://")
        ? rawImageUrl.split("?")[0] ?? null
        : null;
      const description = rawDescription
        .replace(/<img[^>]*>/gi, "")
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<\/?p>/gi, "")
        .replace(/\s+/g, " ")
        .trim();
      const styleKey = getTagText(pmBody, "styleUrl").replace(/^#/, "");

      const pointBody = /<Point>([\s\S]*?)<\/Point>/i.exec(pmBody)?.[1];
      const lineBody = /<LineString>([\s\S]*?)<\/LineString>/i.exec(pmBody)?.[1];

      if (pointBody) {
        const coordText = getTagText(pointBody, "coordinates");
        const pair = parseCoordinatePair(coordText);
        if (pair) {
          pinOrder += 1;
          pinCount += 1;
          const [lat, lng] = pair;
          const baseSlug = `pin-${layer.toLowerCase()}-${slugify(name) || pinOrder}`;
          let slug = baseSlug;
          let dup = 2;
          while (seenPinSlugs.has(slug)) {
            slug = `${baseSlug}-${dup}`;
            dup += 1;
          }
          seenPinSlugs.add(slug);

          pins.push({
            slug,
            orderIndex: pinOrder,
            layer,
            name,
            description,
            lat,
            lng,
            countryCode: inferCountryCode(name, description, lat, lng),
            styleKey: styleKey || layer.toLowerCase(),
            imageUrl: cleanImageUrl,
            priceTier: inferPriceTier(name, description),
            priceLabel: extractPriceLabel(name),
            estimatedEur: extractEstimatedEur(name, description),
            isOffRoute: layer === "OFF_ROUTE_DETOURS" || /\bDETOUR\b/i.test(name),
            isOptional: /optional/i.test(name) || /optional/i.test(description) || layer === "OFF_ROUTE_DETOURS",
          });
        }
      } else if (lineBody) {
        const coordText = getTagText(lineBody, "coordinates");
        const coords = coordText
          .split(/\s+/)
          .map(parseCoordinatePair)
          .filter((p): p is [number, number] => p !== null);

        if (coords.length >= 2) {
          routeOrder += 1;
          lineCount += 1;
          const styleInfo = styleColors.get(styleKey) ?? { colorHex: "#2563EB", width: 3 };
          const baseSlug = `route-${routeOrder}-${slugify(name) || routeOrder}`;
          let slug = baseSlug;
          let dup = 2;
          while (seenRouteSlugs.has(slug)) {
            slug = `${baseSlug}-${dup}`;
            dup += 1;
          }
          seenRouteSlugs.add(slug);

          routeLegs.push({
            slug,
            orderIndex: routeOrder,
            name,
            description,
            mode: inferRouteMode(styleKey, name),
            colorHex: styleInfo.colorHex,
            width: styleInfo.width,
            coordinates: coords,
          });
        }
      }

      pmMatch = pmRegex.exec(folderBody);
    }

    folders.push({ name: folderName, layer, pinCount, lineCount });
    folderMatch = folderRegex.exec(kmlXml);
  }

  return { folders, pins, routeLegs };
}
