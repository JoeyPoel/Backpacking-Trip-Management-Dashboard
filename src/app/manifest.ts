import type { MetadataRoute } from "next";

/**
 * Web App Manifest enabling Add-to-Home-Screen installation directly into On-the-Road Mode (`/today`).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SEA 2027 — On-the-Road Companion",
    short_name: "SEA 2027",
    description:
      "Mobile-first solo trip companion with one-tap itinerary pivots, quick FX expense logging, Plan B cheat-sheet, and offline pocket cache.",
    start_url: "/trip-management-dashboard/today",
    scope: "/trip-management-dashboard",
    display: "standalone",
    orientation: "portrait",
    background_color: "#E6E3DB",
    theme_color: "#1c1917",
  };
}
