"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Resilient Wikimedia/remote spot photo with automatic monochrome emoji fallback
 * when `src` is null or fails to load offline.
 */
export function SpotThumbnail({
  src,
  alt,
  fallbackEmoji,
  variant = "thumb",
  className,
}: {
  src?: string | null;
  alt: string;
  fallbackEmoji: string;
  variant?: "thumb" | "hero";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (variant === "hero") {
    if (!src || failed) return null;
    return (
      <div
        className={cn(
          "relative h-48 w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-100",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-100 text-base",
          className,
        )}
      >
        {fallbackEmoji}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "block h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
