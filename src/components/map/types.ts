import type { MapLayerKeyValue, PinPriceTierValue } from "@/lib/kml-parser";

/**
 * Serialized map pin record rendered in `/map` and synced with the database store.
 */
export interface MapPinRecord {
  id: string;
  slug: string;
  orderIndex: number;
  layer: MapLayerKeyValue;
  name: string;
  description: string;
  lat: number;
  lng: number;
  countryCode: string | null;
  imageUrl?: string | null;
  priceTier: PinPriceTierValue;
  priceLabel: string | null;
  estimatedEur: number | null;
  isOffRoute: boolean;
  isOptional: boolean;
  status: "PLANNED" | "WISHLIST" | "VISITED" | "SKIPPED";
  notes: string | null;
  isUserCreated: boolean;
}

/**
 * Ordered list of toggleable pin layers displayed in the Synced Pin Tracker.
 */
export const PIN_LAYERS: MapLayerKeyValue[] = [
  "MAIN_STOPS",
  "DEPARTURE_HUBS",
  "TEMPLES_CULTURE",
  "CAVES_NATURE",
  "OFF_ROUTE_DETOURS",
  "EXTRA_SLEEPS",
  "EXTRA_FEARS",
  "EXTRA_OCEAN",
  "EXTRA_CULTURE",
];
