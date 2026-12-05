import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges conditional Tailwind CSS class names cleanly.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Safely parses a JSON array of strings, returning an empty array on invalid input.
 */
export function parseStringArray(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
    return [];
  } catch (error: unknown) {
    console.error("Failed to parse string array JSON:", error);
    return [];
  }
}

/**
 * Safely parses recommended hostel JSON entries.
 */
export interface RecommendedHostel {
  name: string;
  priceRange: string;
  note?: string;
  url?: string;
}

/**
 * Parses a stop's `recommendedHostelsJson` field into typed objects.
 */
export function parseHostelsJson(json: string | null | undefined): RecommendedHostel[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is RecommendedHostel => {
      return (
        typeof item === "object" &&
        item !== null &&
        "name" in item &&
        typeof (item as { name: unknown }).name === "string" &&
        "priceRange" in item &&
        typeof (item as { priceRange: unknown }).priceRange === "string"
      );
    });
  } catch (error: unknown) {
    console.error("Failed to parse hostels JSON:", error);
    return [];
  }
}
