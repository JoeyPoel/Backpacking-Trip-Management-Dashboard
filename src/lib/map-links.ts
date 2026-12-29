export const DEFAULT_MY_MAPS_MID = "10kQBTO8p5BMNVDwD-sgrP4FvNDDCJWE";
const CUSTOM_MID_STORAGE_KEY = "sea_custom_my_maps_mid_v1";

export interface MapPointFocus {
  title: string;
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
}

/**
 * Safely extracts a Google My Maps `mid` identifier from a raw ID, viewer/embed URL,
 * or pasted `<iframe>` snippet. Returns `null` for invalid or unsafe inputs.
 */
export function extractMyMapsMid(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match `mid=...` inside a URL or iframe snippet
  const midMatch = /[?&]mid=([A-Za-z0-9_-]{12,120})/.exec(trimmed);
  if (midMatch?.[1]) {
    return midMatch[1];
  }

  // Match raw Google My Maps ID directly
  if (/^[A-Za-z0-9_-]{12,120}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Builds a public Google My Maps embed URL without the `/u/0/` account-index bug,
 * optionally centering on a stop or pin coordinate.
 */
export function buildMyMapsEmbedUrl(
  mid: string = DEFAULT_MY_MAPS_MID,
  focus?: { lat: number; lng: number; zoom?: number } | null,
): string {
  const safeMid = extractMyMapsMid(mid) ?? DEFAULT_MY_MAPS_MID;
  const base = `https://www.google.com/maps/d/embed?mid=${encodeURIComponent(safeMid)}&ehbc=2E312F`;
  if (focus && Number.isFinite(focus.lat) && Number.isFinite(focus.lng)) {
    const zoom = focus.zoom ?? 10;
    return `${base}&ll=${focus.lat.toFixed(5)},${focus.lng.toFixed(5)}&z=${zoom}`;
  }
  return base;
}

/**
 * Builds a public Google My Maps full-viewer URL without the `/u/0/` account-index bug.
 */
export function buildMyMapsViewerUrl(mid: string = DEFAULT_MY_MAPS_MID): string {
  const safeMid = extractMyMapsMid(mid) ?? DEFAULT_MY_MAPS_MID;
  return `https://www.google.com/maps/d/viewer?mid=${encodeURIComponent(safeMid)}`;
}

/**
 * Resolves a human-readable or coordinate query string for Google Maps search/directions/embed.
 */
function resolveMapQuery(target: {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  label?: string;
}): string {
  if (target.address && target.address.trim().length > 0) {
    return target.address.trim();
  }
  if (
    target.lat != null &&
    target.lng != null &&
    Number.isFinite(target.lat) &&
    Number.isFinite(target.lng)
  ) {
    return `${target.lat.toFixed(6)},${target.lng.toFixed(6)}`;
  }
  return (target.label ?? "").trim();
}

/**
 * Builds a zero-API-key Google Maps street-level embed URL for a single stop, address, or pin.
 */
export function buildSpotEmbedUrl(target: {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  label?: string;
  zoom?: number;
}): string {
  const query = resolveMapQuery(target);
  const zoom = target.zoom ?? 14;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
}

/**
 * Builds a Google Maps turn-by-turn directions deep link (opens native app on iOS/Android).
 */
export function buildDirectionsUrl(target: {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  label?: string;
}): string {
  const destination = resolveMapQuery(target);
  if (!destination) return "https://www.google.com/maps";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/**
 * Computes great-circle Haversine distance in kilometers rounded to 1 decimal place.
 */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(r * c * 10) / 10;
}

/**
 * Reads the user's saved custom Google My Maps ID from `localStorage`, if any.
 */
export function getSavedMyMapsMid(): string | null {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_MID_STORAGE_KEY);
    return raw ? extractMyMapsMid(raw) : null;
  } catch (error: unknown) {
    console.error("Failed to read custom My Maps ID:", error);
    return null;
  }
}

/**
 * Saves or clears a custom Google My Maps ID in `localStorage`.
 */
export function setSavedMyMapsMid(mid: string | null): void {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
  try {
    if (mid) window.localStorage.setItem(CUSTOM_MID_STORAGE_KEY, mid);
    else window.localStorage.removeItem(CUSTOM_MID_STORAGE_KEY);
  } catch (error: unknown) {
    console.error("Failed to save custom My Maps ID:", error);
  }
}
