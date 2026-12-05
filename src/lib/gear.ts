export type GearCategoryValue =
  | "BAG_SYSTEM"
  | "FOOTWEAR_CLOTHING"
  | "HOSTEL_EXPEDITION"
  | "ELECTRONICS"
  | "HEALTH_TOILETRIES"
  | "FINANCE_DOCS";

export type GearStatusValue = "TO_BUY" | "ALREADY_OWNED" | "ORDERED" | "PACKED";
export type GearTierValue = "BUDGET" | "MID_RANGE" | "CUSTOM";
export type GearLinkStatusValue =
  | "VERIFIED_PRODUCT_URL"
  | "RETAILER_SEARCH_LINK"
  | "USER_CUSTOM";

export const BAG_CAPACITY_LITERS = 40;
export const BAG_WARN_LITERS = 36;
export const AIRASIA_CABIN_LIMIT_KG = 7.0;
export const TARGET_ONEBAG_MIN_KG = 8.5;
export const TARGET_ONEBAG_MAX_KG = 9.5;
export const SCOOT_CABIN_LIMIT_KG = 10.0;
export const LAPTOP_WEIGHT_GRAMS = 1650;
export const LAPTOP_VOLUME_LITERS = 2.5;

export interface GearItemLike {
  status: GearStatusValue | string;
  selectedTier: GearTierValue | string;
  quantity: number;
  wornOnTransit: boolean;
  estimatedVolumeLiters: number;
  estimatedWeightGrams: number;
  budgetPriceEur: number;
  midRangePriceEur: number;
  actualPaidEur: number | null;
  includedInMainBudget: boolean;
}

export interface GearTelemetry {
  inBagVolumeLiters: number;
  wornVolumeLiters: number;
  spareVolumeLiters: number;
  volumeState: "OK" | "WARN" | "OVER";
  inBagWeightGrams: number;
  inBagWeightKg: number;
  wornWeightGrams: number;
  exceedsAirAsiaCabin: boolean;
  exceedsTargetRange: boolean;
  exceedsScootLimit: boolean;
  stillToBuyEur: number;
  alreadyOwnedSavingsEur: number;
  actualPaidEur: number;
  projectedGearSpendEur: number;
  packedCount: number;
  toBuyCount: number;
  ownedCount: number;
  orderedCount: number;
  totalCount: number;
}

export const GEAR_CATEGORY_META: Record<
  GearCategoryValue,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  BAG_SYSTEM: {
    label: "Bag System",
    shortLabel: "Bags",
    badgeClass: "border-stone-300 bg-stone-100 text-stone-800",
  },
  FOOTWEAR_CLOTHING: {
    label: "Footwear & Clothing",
    shortLabel: "Clothing",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-900",
  },
  HOSTEL_EXPEDITION: {
    label: "Hostel & Expedition",
    shortLabel: "Expedition",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  ELECTRONICS: {
    label: "Electronics & Power",
    shortLabel: "Tech",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
  },
  HEALTH_TOILETRIES: {
    label: "Health & Toiletries",
    shortLabel: "Health",
    badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
  },
  FINANCE_DOCS: {
    label: "Finance & Cards",
    shortLabel: "Finance",
    badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
};

export const GEAR_STATUS_META: Record<
  GearStatusValue,
  { label: string; badgeClass: string }
> = {
  TO_BUY: {
    label: "To Buy",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-900",
  },
  ALREADY_OWNED: {
    label: "Already Owned",
    badgeClass: "border-stone-200 bg-stone-100 text-stone-700",
  },
  ORDERED: {
    label: "Ordered",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
  },
  PACKED: {
    label: "Packed",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
};

export const GEAR_LINK_STATUS_META: Record<
  GearLinkStatusValue,
  { label: string; badgeClass: string }
> = {
  VERIFIED_PRODUCT_URL: {
    label: "Verified URL",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  RETAILER_SEARCH_LINK: {
    label: "Retailer Search",
    badgeClass: "border-stone-200 bg-stone-50 text-stone-600",
  },
  USER_CUSTOM: {
    label: "Custom Link",
    badgeClass: "border-sky-200 bg-sky-50 text-sky-700",
  },
};

/**
 * Safely parses `tripTags` JSON or comma-separated string into display tags.
 */
export function parseGearTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
      }
    } catch {
      return [];
    }
  }
  return trimmed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Resolves unit price for a gear item given a pricing tier (`BUDGET` vs `MID_RANGE`) and optional `actualPaidEur`.
 */
export function resolveGearUnitPriceEur(
  item: Pick<GearItemLike, "selectedTier" | "budgetPriceEur" | "midRangePriceEur" | "actualPaidEur">,
  pricingTier: "BUDGET" | "MID_RANGE",
): number {
  if (item.selectedTier === "CUSTOM" && item.actualPaidEur != null) {
    return item.actualPaidEur;
  }
  return pricingTier === "MID_RANGE" ? item.midRangePriceEur : item.budgetPriceEur;
}

/**
 * Computes live one-bag volume, weight, airline threshold warnings, and shopping spend totals.
 * Items with `wornOnTransit: true` are excluded from in-bag volume/weight; items with
 * `includedInMainBudget: true` (e.g. Airalo eSIM) are excluded from gear-spend totals.
 */
export function computeGearTelemetry(
  items: GearItemLike[],
  options?: {
    includeLaptop?: boolean;
    pricingTier?: "BUDGET" | "MID_RANGE";
  },
): GearTelemetry {
  const includeLaptop = options?.includeLaptop ?? false;
  const pricingTier = options?.pricingTier ?? "BUDGET";

  let inBagVolume = includeLaptop ? LAPTOP_VOLUME_LITERS : 0;
  let wornVolume = 0;
  let inBagWeightGrams = includeLaptop ? LAPTOP_WEIGHT_GRAMS : 0;
  let wornWeightGrams = 0;

  let stillToBuyEur = 0;
  let alreadyOwnedSavingsEur = 0;
  let actualPaidEur = 0;
  let projectedGearSpendEur = 0;

  let packedCount = 0;
  let toBuyCount = 0;
  let ownedCount = 0;
  let orderedCount = 0;

  for (const item of items) {
    const qty = Math.max(1, item.quantity || 1);
    const vol = item.estimatedVolumeLiters * qty;
    const wt = item.estimatedWeightGrams * qty;

    if (item.wornOnTransit) {
      wornVolume += vol;
      wornWeightGrams += wt;
    } else {
      inBagVolume += vol;
      inBagWeightGrams += wt;
    }

    if (item.status === "PACKED") packedCount += 1;
    else if (item.status === "TO_BUY") toBuyCount += 1;
    else if (item.status === "ALREADY_OWNED") ownedCount += 1;
    else if (item.status === "ORDERED") orderedCount += 1;

    if (item.includedInMainBudget) {
      continue;
    }

    const tierTotal = resolveGearUnitPriceEur(item, pricingTier) * qty;
    if (item.actualPaidEur != null) {
      actualPaidEur += item.actualPaidEur;
    }

    if (item.status === "TO_BUY") {
      stillToBuyEur += item.actualPaidEur ?? tierTotal;
      projectedGearSpendEur += item.actualPaidEur ?? tierTotal;
    } else if (item.status === "ALREADY_OWNED") {
      alreadyOwnedSavingsEur += tierTotal;
    } else {
      projectedGearSpendEur += item.actualPaidEur ?? tierTotal;
    }
  }

  const inBagVolumeRounded = Math.round(inBagVolume * 10) / 10;
  const wornVolumeRounded = Math.round(wornVolume * 10) / 10;
  const spareVolumeRounded = Math.round((BAG_CAPACITY_LITERS - inBagVolumeRounded) * 10) / 10;
  const inBagWeightKg = Math.round((inBagWeightGrams / 1000) * 100) / 100;

  const volumeState: "OK" | "WARN" | "OVER" =
    inBagVolumeRounded > BAG_CAPACITY_LITERS
      ? "OVER"
      : inBagVolumeRounded > BAG_WARN_LITERS
        ? "WARN"
        : "OK";

  return {
    inBagVolumeLiters: inBagVolumeRounded,
    wornVolumeLiters: wornVolumeRounded,
    spareVolumeLiters: spareVolumeRounded,
    volumeState,
    inBagWeightGrams,
    inBagWeightKg,
    wornWeightGrams,
    exceedsAirAsiaCabin: inBagWeightKg > AIRASIA_CABIN_LIMIT_KG,
    exceedsTargetRange: inBagWeightKg > TARGET_ONEBAG_MAX_KG,
    exceedsScootLimit: inBagWeightKg > SCOOT_CABIN_LIMIT_KG,
    stillToBuyEur: Math.round(stillToBuyEur * 100) / 100,
    alreadyOwnedSavingsEur: Math.round(alreadyOwnedSavingsEur * 100) / 100,
    actualPaidEur: Math.round(actualPaidEur * 100) / 100,
    projectedGearSpendEur: Math.round(projectedGearSpendEur * 100) / 100,
    packedCount,
    toBuyCount,
    ownedCount,
    orderedCount,
    totalCount: items.length,
  };
}

/**
 * Checks whether a hostname or resolved IP address points to loopback, link-local,
 * metadata, or RFC 1918 private space (SSRF protection for server-side metadata fetch).
 */
export function isBlockedIpOrHost(hostOrIp: string): boolean {
  const normalized = hostOrIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalized) return true;

  if (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized.endsWith(".local") ||
    normalized.endsWith(".internal") ||
    normalized === "0.0.0.0" ||
    normalized === "::" ||
    normalized === "::1"
  ) {
    return true;
  }

  // Handle IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  const ipv4Candidate = normalized.startsWith("::ffff:")
    ? normalized.slice("::ffff:".length)
    : normalized;

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ipv4Candidate);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    const c = Number(ipv4Match[3]);
    const d = Number(ipv4Match[4]);
    if ([a, b, c, d].some((oct) => oct > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    return false;
  }

  // IPv6 ULA (fc00::/7) and link-local (fe80::/10)
  if (/^(fc|fd)[0-9a-f]{0,2}:/i.test(normalized)) return true;
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;

  return false;
}

/**
 * Formats a clean retailer display name from a product URL hostname.
 */
export function deriveRetailerName(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, "");
  const known: Record<string, string> = {
    "decathlon.nl": "Decathlon NL",
    "bever.nl": "Bever",
    "kruidvat.nl": "Kruidvat",
    "bol.com": "Bol.com",
    "amazon.nl": "Amazon NL",
    "airalo.com": "Airalo",
    "traderepublic.com": "Trade Republic",
    "wise.com": "Wise",
    "osprey.com": "Osprey",
  };
  if (known[clean]) return known[clean];
  const root = clean.split(".")[0] ?? clean;
  return root.charAt(0).toUpperCase() + root.slice(1);
}
