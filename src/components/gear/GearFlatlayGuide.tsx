"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronRight, Maximize2, X } from "lucide-react";
import { Card } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";

/**
 * Collapsible visual 40L one-bag packing flat-lay guide with click-to-zoom lightbox.
 */
export function GearFlatlayGuide() {
  const [guideOpen, setGuideOpen] = useState(true);
  const [guideZoomOpen, setGuideZoomOpen] = useState(false);

  return (
    <>
      <Card className="overflow-hidden border-l-4 border-l-amber-600">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-serif text-base font-semibold text-stone-950">
              Visual One-Bag Flat-Lay Guide (40L Complete Kit)
            </h2>
            <p className="text-xs text-stone-700">
              Row 1: Bag &amp; Cubes · Row 2: Footwear &amp; Tops · Row 3: Bottoms &amp; Layers ·
              Row 4: Sleep &amp; Water · Row 5: Tech, ≤100 ml Toiletries &amp; Docs
            </p>
          </div>
          <div className="flex items-center gap-2">
            {guideOpen ? (
              <button
                type="button"
                onClick={() => setGuideZoomOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 hover:bg-stone-100"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Zoom
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 hover:bg-stone-100"
            >
              {guideOpen ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" /> Hide
                </>
              ) : (
                <>
                  <ChevronRight className="h-3.5 w-3.5" /> Show Guide
                </>
              )}
            </button>
          </div>
        </div>
        {guideOpen ? (
          <button
            type="button"
            onClick={() => setGuideZoomOpen(true)}
            className="block w-full cursor-zoom-in bg-stone-100 p-3 text-left sm:p-4"
            aria-label="Enlarge one-bag packing flat-lay guide"
          >
            <Image
              src={withBasePath("/images/gear/one-bag-flatlay-guide.jpg")}
              alt="Complete 40L Southeast Asia one-bag packing flat-lay guide"
              width={1600}
              height={1194}
              priority
              className="h-auto w-full rounded-xl border border-stone-300 object-cover shadow-sm"
            />
          </button>
        ) : null}
      </Card>

      {guideZoomOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/90 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setGuideZoomOpen(false)}
        >
          <div
            className="relative max-h-[92vh] max-w-6xl overflow-auto rounded-2xl border border-stone-700 bg-stone-900 p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setGuideZoomOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-stone-950/80 text-white hover:bg-stone-800"
              aria-label="Close zoom view"
            >
              <X className="h-5 w-5" />
            </button>
            <Image
              src={withBasePath("/images/gear/one-bag-flatlay-guide.jpg")}
              alt="Enlarged 40L Southeast Asia one-bag packing flat-lay guide"
              width={1600}
              height={1194}
              className="h-auto w-full rounded-xl object-contain"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
