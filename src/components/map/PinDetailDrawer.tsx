"use client";

import { ExternalLink, Navigation, Trash2, X } from "lucide-react";
import { Card, CountryBadge } from "@/components/ui/Primitives";
import { SpotThumbnail } from "@/components/map/SpotThumbnail";
import { MAP_LAYER_META } from "@/lib/kml-parser";
import { buildDirectionsUrl } from "@/lib/map-links";
import { cn } from "@/lib/utils";
import type { MapPinRecord } from "@/components/map/types";

/**
 * Side drawer displaying details, status switcher, field notes editor, and delete action
 * for the currently selected map pin.
 */
export function PinDetailDrawer({
  pin,
  noteDraft,
  saving,
  onNoteDraftChange,
  onClose,
  onUpdateStatus,
  onSaveNotes,
  onDelete,
}: {
  pin: MapPinRecord;
  noteDraft: string;
  saving: boolean;
  onNoteDraftChange: (value: string) => void;
  onClose: () => void;
  onUpdateStatus: (status: MapPinRecord["status"]) => void;
  onSaveNotes: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="flex flex-col justify-between p-4 lg:col-span-5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700">
              {MAP_LAYER_META[pin.layer].emoji} {MAP_LAYER_META[pin.layer].shortLabel}
            </span>
            {pin.countryCode ? <CountryBadge countryCode={pin.countryCode} /> : null}
            {pin.isOffRoute ? (
              <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-800">
                Off-Route
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            aria-label="Close pin details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <SpotThumbnail
          src={pin.imageUrl}
          alt={pin.name}
          fallbackEmoji={MAP_LAYER_META[pin.layer].emoji}
          variant="hero"
        />

        <div>
          <h2 className="font-serif text-lg font-medium text-stone-900">{pin.name}</h2>
          <p className="mt-0.5 font-mono text-xs text-stone-400">
            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
          </p>
        </div>

        {pin.priceLabel ? (
          <div className="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
            {pin.priceLabel}
          </div>
        ) : null}

        {pin.description ? (
          <p className="whitespace-pre-line rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm leading-relaxed text-stone-800">
            {pin.description}
          </p>
        ) : null}

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Pin Status
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(["PLANNED", "WISHLIST", "VISITED", "SKIPPED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                disabled={saving}
                onClick={() => onUpdateStatus(st)}
                className={cn(
                  "rounded-lg border py-1.5 text-xs font-medium transition-colors",
                  pin.status === st
                    ? st === "VISITED"
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : st === "WISHLIST"
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Personal Field Notes
          </label>
          <textarea
            rows={3}
            value={noteDraft}
            onChange={(e) => onNoteDraftChange(e.target.value)}
            placeholder="Driver tips, opening hours, ticket notes..."
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm outline-none focus:border-stone-400 focus:bg-white"
          />
          <button
            type="button"
            disabled={saving}
            onClick={onSaveNotes}
            className="mt-2 w-full rounded-xl bg-stone-900 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50"
          >
            Save Notes
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildDirectionsUrl({ lat: pin.lat, lng: pin.lng, label: pin.name })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
          >
            <Navigation className="h-3.5 w-3.5" />
            Directions
          </a>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Google Maps
          </a>
        </div>
        {pin.isUserCreated ? (
          <button
            type="button"
            disabled={saving}
            onClick={onDelete}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        ) : null}
      </div>
    </Card>
  );
}
