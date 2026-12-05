"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Backpack,
  BatteryCharging,
  CreditCard,
  Footprints,
  HeartPulse,
  Tent,
} from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import { GEAR_CATEGORY_META, type GearCategoryValue } from "@/lib/gear";
import { cn } from "@/lib/utils";

function CategoryFallbackIcon({ category }: { category: GearCategoryValue | string }) {
  const cls = "h-7 w-7 text-stone-400";
  switch (category) {
    case "BAG_SYSTEM":
      return <Backpack className={cls} />;
    case "FOOTWEAR_CLOTHING":
      return <Footprints className={cls} />;
    case "HOSTEL_EXPEDITION":
      return <Tent className={cls} />;
    case "ELECTRONICS":
      return <BatteryCharging className={cls} />;
    case "FINANCE_DOCS":
      return <CreditCard className={cls} />;
    default:
      return <HeartPulse className={cls} />;
  }
}

/**
 * Resilient 3-tier product image thumbnail: renders local/fetched `imageUrl` via Next Image,
 * automatically falling back to a crisp monochrome category icon card on null or `onError`.
 */
export function GearImageThumb({
  imageUrl,
  name,
  category,
  className,
}: {
  imageUrl: string | null | undefined;
  name: string;
  category: GearCategoryValue | string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && imageUrl !== failedUrl);
  const catMeta =
    category in GEAR_CATEGORY_META
      ? GEAR_CATEGORY_META[category as GearCategoryValue]
      : { shortLabel: "Gear" };

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-100",
        className,
      )}
    >
      {showImage && imageUrl ? (
        <Image
          src={withBasePath(imageUrl)}
          alt={name}
          width={320}
          height={240}
          unoptimized
          onError={() => setFailedUrl(imageUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
          <CategoryFallbackIcon category={category} />
          <span className="font-mono text-[9px] uppercase tracking-wider text-stone-400">
            {catMeta.shortLabel}
          </span>
        </div>
      )}
    </div>
  );
}
