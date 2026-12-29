import { getStopMedia } from "./destination-media";

export type ActivityCategoryKey =
  | "SIGHT"
  | "HIKE"
  | "PARTY"
  | "TRANSIT"
  | "ADMIN"
  | "RECOVERY"
  | "DIVE";

export interface ActivityCategoryMeta {
  label: string;
  badgeHex: string;
  badgeClass: string;
}

/**
 * Visual badge metadata for every DayActivity category.
 */
export const ACTIVITY_CATEGORY_META: Record<ActivityCategoryKey, ActivityCategoryMeta> = {
  SIGHT: {
    label: "Sight & Culture",
    badgeHex: "#EA580C",
    badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
  },
  HIKE: {
    label: "Hike & Trek",
    badgeHex: "#059669",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  PARTY: {
    label: "Social & Nightlife",
    badgeHex: "#C026D3",
    badgeClass: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800",
  },
  TRANSIT: {
    label: "Transit",
    badgeHex: "#0284C7",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
  },
  ADMIN: {
    label: "Visa / Admin / ATM",
    badgeHex: "#D97706",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  RECOVERY: {
    label: "Rest & Buffer",
    badgeHex: "#57534E",
    badgeClass: "border-stone-200 bg-stone-100 text-stone-700",
  },
  DIVE: {
    label: "Dive & Reef",
    badgeHex: "#0891B2",
    badgeClass: "border-cyan-200 bg-cyan-50 text-cyan-800",
  },
};

export interface ActivityMediaResult {
  image: string;
  alt: string;
  meta: ActivityCategoryMeta;
}

/**
 * Resolves a real local photograph among the 14 destination & activity PNGs for any activity.
 */
export function getActivityMedia(input: {
  title: string;
  category?: string | null;
  countryCode?: string | null;
  stopSlug?: string | null;
  customImageUrl?: string | null;
}): ActivityMediaResult {
  const catKey = (
    input.category && input.category in ACTIVITY_CATEGORY_META ? input.category : "SIGHT"
  ) as ActivityCategoryKey;
  const meta = ACTIVITY_CATEGORY_META[catKey];
  if (input.customImageUrl) {
    return { image: input.customImageUrl, alt: input.title, meta };
  }
  const lower = input.title.toLowerCase();
  const stopSlug = input.stopSlug ?? "";
  const cc = input.countryCode ?? "TH";

  // 1. Specific iconic activity matches -> 14 real local PNGs
  if (
    lower.includes("grand palace") ||
    lower.includes("wat pho") ||
    lower.includes("wat arun") ||
    lower.includes("golden mount") ||
    (cc === "TH" && lower.includes("temple") && !lower.includes("chiang mai"))
  ) {
    return { image: "/images/activities/grand-palace.webp", alt: input.title, meta };
  }

  if (
    lower.includes("night market") ||
    lower.includes("song wat") ||
    lower.includes("chinatown") ||
    lower.includes("jonker") ||
    lower.includes("hawker") ||
    lower.includes("street food") ||
    lower.includes("brickfields") ||
    lower.includes("cooking") ||
    lower.includes("dinner") ||
    lower.includes("petaling")
  ) {
    return { image: "/images/activities/street-food-market.webp", alt: input.title, meta };
  }

  if (
    lower.includes("train") ||
    lower.includes("srt") ||
    lower.includes("kai ") ||
    lower.includes("ktm") ||
    lower.includes("logawa") ||
    lower.includes("sri tanjung") ||
    lower.includes("airport rail") ||
    lower.includes("yia →") ||
    lower.includes("yia->")
  ) {
    return { image: "/images/activities/sleeper-train.webp", alt: input.title, meta };
  }

  if (
    catKey === "DIVE" ||
    lower.includes("padi") ||
    lower.includes("dive") ||
    lower.includes("snorkel") ||
    lower.includes("manta") ||
    lower.includes("whale shark") ||
    lower.includes("saleh bay")
  ) {
    return { image: "/images/activities/scuba-diving.webp", alt: input.title, meta };
  }

  if (
    lower.includes("bromo") ||
    lower.includes("ijen") ||
    lower.includes("borobudur") ||
    lower.includes("prambanan") ||
    lower.includes("keraton") ||
    lower.includes("taman sari") ||
    lower.includes("yogyakarta") ||
    lower.includes("king kong hill")
  ) {
    return { image: "/images/destinations/java-bromo.webp", alt: input.title, meta };
  }

  if (
    lower.includes("komodo") ||
    lower.includes("wanua") ||
    lower.includes("padar") ||
    lower.includes("rinjani") ||
    lower.includes("labuan bajo") ||
    lower.includes("penida") ||
    lower.includes("bangsal")
  ) {
    return { image: "/images/destinations/komodo-rinjani.webp", alt: input.title, meta };
  }

  if (
    lower.includes("ubud") ||
    lower.includes("canggu") ||
    lower.includes("surf") ||
    lower.includes("uluwatu") ||
    lower.includes("monkey forest") ||
    lower.includes("tirta empul") ||
    lower.includes("campuhan") ||
    lower.includes("bali") ||
    lower.includes("old man") ||
    lower.includes("sand bar")
  ) {
    return { image: "/images/destinations/bali-ubud.webp", alt: input.title, meta };
  }

  if (
    lower.includes("gardens by the bay") ||
    lower.includes("marina bay") ||
    lower.includes("singapore") ||
    lower.includes("sgac") ||
    lower.includes("boat quay")
  ) {
    return { image: "/images/destinations/singapore.webp", alt: input.title, meta };
  }

  if (
    lower.includes("canopy") ||
    lower.includes("taman negara") ||
    lower.includes("rapid") ||
    lower.includes("orang asli") ||
    lower.includes("jungle") ||
    lower.includes("perhilitan") ||
    lower.includes("jerantut") ||
    lower.includes("tea") ||
    lower.includes("cameron")
  ) {
    return { image: "/images/destinations/taman-negara.webp", alt: input.title, meta };
  }

  if (lower.includes("perhentian") || lower.includes("kuta lombok")) {
    return { image: "/images/destinations/perhentian.webp", alt: input.title, meta };
  }

  if (
    lower.includes("penang") ||
    lower.includes("george town") ||
    lower.includes("batu caves") ||
    lower.includes("petronas") ||
    lower.includes("klcc") ||
    lower.includes("malacca") ||
    lower.includes("melaka")
  ) {
    return { image: "/images/destinations/penang-kl.webp", alt: input.title, meta };
  }

  if (
    lower.includes("full moon") ||
    lower.includes("haad rin") ||
    lower.includes("koh phangan") ||
    lower.includes("koh tao") ||
    lower.includes("bottle beach") ||
    lower.includes("sairee") ||
    lower.includes("gili") ||
    lower.includes("eka jaya") ||
    lower.includes("lomprayah")
  ) {
    return { image: "/images/destinations/thai-islands.webp", alt: input.title, meta };
  }

  if (
    lower.includes("chiang mai") ||
    lower.includes("monk's trail") ||
    lower.includes("wat pha lat") ||
    lower.includes("elephant") ||
    lower.includes("doi inthanon") ||
    lower.includes("pai")
  ) {
    return { image: "/images/destinations/chiang-mai.webp", alt: input.title, meta };
  }

  return {
    image: getStopMedia(stopSlug, cc).image,
    alt: input.title,
    meta,
  };
}

/**
 * Resolves a matching local photograph for any TransitLeg or Flight item.
 */
export function getTransitMedia(
  title: string,
  mode: string,
  countryCode: string,
): string {
  const lower = title.toLowerCase();
  if (mode === "LIVEABOARD" || lower.includes("wanua") || lower.includes("komodo")) {
    return "/images/destinations/komodo-rinjani.webp";
  }
  if (
    mode === "TRAIN" ||
    mode === "RAIL_BORDER" ||
    lower.includes("train") ||
    lower.includes("srt") ||
    lower.includes("kai") ||
    lower.includes("ktm")
  ) {
    return "/images/activities/sleeper-train.webp";
  }
  if (mode === "FERRY_CATAMARAN" || lower.includes("ferry") || lower.includes("boat")) {
    return countryCode === "MY"
      ? "/images/destinations/perhentian.webp"
      : "/images/destinations/thai-islands.webp";
  }
  if (lower.includes("taman negara") || lower.includes("cameron")) {
    return "/images/destinations/taman-negara.webp";
  }
  if (lower.includes("singapore") || lower.includes("melaka")) {
    return "/images/destinations/singapore.webp";
  }
  return getStopMedia("", countryCode).image;
}
