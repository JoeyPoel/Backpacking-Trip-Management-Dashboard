"use client";

import { useState } from "react";
import { MapPin as MapPinIcon, X } from "lucide-react";
import { Card } from "@/components/ui/Primitives";
import { apiRequest } from "@/lib/api-client";
import {
  MAP_LAYER_META,
  PRICE_TIER_META,
  type MapLayerKeyValue,
  type PinPriceTierValue,
} from "@/lib/kml-parser";
import { PIN_LAYERS, type MapPinRecord } from "@/components/map/types";

/**
 * Modal form for creating a custom user-defined map pin via `POST /api/map/pins`.
 */
export function AddPinModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (pin: MapPinRecord) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    layer: "OFF_ROUTE_DETOURS" as MapLayerKeyValue,
    countryCode: "VN",
    lat: "",
    lng: "",
    priceTier: "NONE" as PinPriceTierValue,
    priceLabel: "",
    description: "",
  });

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const lat = Number.parseFloat(form.lat);
    const lng = Number.parseFloat(form.lng);
    if (!form.name.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return;

    setSaving(true);
    try {
      const result = await apiRequest<{ pin: MapPinRecord }>("/api/map/pins", {
        method: "POST",
        body: {
          name: form.name.trim(),
          layer: form.layer,
          countryCode: form.countryCode.trim() || null,
          lat,
          lng,
          priceTier: form.priceTier,
          priceLabel: form.priceLabel.trim() || null,
          description: form.description.trim(),
          isOffRoute: form.layer === "OFF_ROUTE_DETOURS",
          status: "WISHLIST",
        },
      });
      if (result.ok) {
        onCreated(result.data.pin);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <Card className="w-full max-w-md p-5 shadow-2xl" style={{ backgroundColor: "#fff" }}>
        <div onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4 text-stone-700" />
              <h3 className="font-serif text-lg font-medium text-stone-900">Add Custom Pin</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-stone-400 hover:bg-stone-100"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
            <div>
              <label className="font-medium text-stone-700">Name *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g., Secret Waterfall near Pai"
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-stone-400"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-medium text-stone-700">Layer</label>
                <select
                  value={form.layer}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      layer: e.target.value as MapLayerKeyValue,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2"
                >
                  {PIN_LAYERS.map((l) => (
                    <option key={l} value={l}>
                      {MAP_LAYER_META[l].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-stone-700">Country Code</label>
                <input
                  type="text"
                  maxLength={4}
                  value={form.countryCode}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, countryCode: e.target.value.toUpperCase() }))
                  }
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 uppercase"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-medium text-stone-700">Latitude *</label>
                <input
                  required
                  type="number"
                  step="any"
                  value={form.lat}
                  onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
                  placeholder="19.3582"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Longitude *</label>
                <input
                  required
                  type="number"
                  step="any"
                  value={form.lng}
                  onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))}
                  placeholder="98.4404"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-medium text-stone-700">Price Tier</label>
                <select
                  value={form.priceTier}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      priceTier: e.target.value as PinPriceTierValue,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2"
                >
                  {(Object.keys(PRICE_TIER_META) as PinPriceTierValue[]).map((t) => (
                    <option key={t} value={t}>
                      {PRICE_TIER_META[t].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-stone-700">Price Label</label>
                <input
                  type="text"
                  value={form.priceLabel}
                  onChange={(e) => setForm((f) => ({ ...f, priceLabel: e.target.value }))}
                  placeholder="~€15"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="font-medium text-stone-700">Description / Tips</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-200 px-3 py-2 font-medium text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-800 disabled:opacity-50"
              >
                Save Pin
              </button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
