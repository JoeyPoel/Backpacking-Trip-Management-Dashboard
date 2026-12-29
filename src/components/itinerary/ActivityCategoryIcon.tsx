"use client";

import { Compass, Footprints, Landmark, Music, Sparkles, Train, Waves } from "lucide-react";

/**
 * Renders a small semantic Lucide icon matching an itinerary activity category.
 */
export function ActivityCategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "HIKE":
      return <Footprints className="h-3.5 w-3.5 text-emerald-700" />;
    case "PARTY":
      return <Music className="h-3.5 w-3.5 text-fuchsia-700" />;
    case "DIVE":
      return <Waves className="h-3.5 w-3.5 text-cyan-700" />;
    case "TRANSIT":
      return <Train className="h-3.5 w-3.5 text-sky-700" />;
    case "ADMIN":
      return <Compass className="h-3.5 w-3.5 text-amber-700" />;
    case "RECOVERY":
      return <Sparkles className="h-3.5 w-3.5 text-stone-600" />;
    default:
      return <Landmark className="h-3.5 w-3.5 text-orange-700" />;
  }
}
