"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import {
  fetchGearProductMetadata,
  uploadGearLocalImage,
} from "@/components/gear/gear-media-helpers";
import { apiRequest } from "@/lib/api-client";
import type { GearCategoryValue, GearStatusValue } from "@/lib/gear";

/**
 * Modal form for creating a custom one-bag gear item via `POST /api/gear`,
 * with optional URL metadata auto-fill and local photo upload.
 */
export function GearAddModal({
  defaultPricingTier,
  onClose,
  onCreated,
}: {
  defaultPricingTier: "BUDGET" | "MID_RANGE";
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<GearCategoryValue>("HOSTEL_EXPEDITION");
  const [status, setStatus] = useState<GearStatusValue>("TO_BUY");
  const [worn, setWorn] = useState(false);
  const [volume, setVolume] = useState("0.5");
  const [weight, setWeight] = useState("150");
  const [budgetPrice, setBudgetPrice] = useState("20");
  const [midPrice, setMidPrice] = useState("35");
  const [purchaseUrl, setPurchaseUrl] = useState("");
  const [retailerName, setRetailerName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [whyNeeded, setWhyNeeded] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFetchMeta(): Promise<void> {
    if (!purchaseUrl.trim()) return;
    setFetchingMeta(true);
    setError(null);
    try {
      const res = await fetchGearProductMetadata(purchaseUrl);
      if (res.ok) {
        if (res.title && !name.trim()) setName(res.title);
        if (res.imageUrl) setImageUrl(res.imageUrl);
        if (res.retailerName) setRetailerName(res.retailerName);
      } else {
        setError(res.status.text);
      }
    } finally {
      setFetchingMeta(false);
    }
  }

  async function handleUpload(file: File): Promise<void> {
    setUploading(true);
    setError(null);
    try {
      const res = await uploadGearLocalImage(file);
      if (res.ok && res.imageUrl) setImageUrl(res.imageUrl);
      else if (!res.ok) setError(res.status.text);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!name.trim() || !whyNeeded.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiRequest("/api/gear", {
        method: "POST",
        body: {
          name: name.trim(),
          category,
          status,
          selectedTier: defaultPricingTier,
          quantity: 1,
          wornOnTransit: worn,
          estimatedVolumeLiters: Number(volume) || 0,
          estimatedWeightGrams: Math.round(Number(weight) || 0),
          budgetPriceEur: Number(budgetPrice) || 0,
          midRangePriceEur: Number(midPrice) || Number(budgetPrice) || 0,
          retailerName: retailerName.trim() || null,
          purchaseUrl: purchaseUrl.trim() || null,
          linkStatus: purchaseUrl.trim() ? "VERIFIED_PRODUCT_URL" : "USER_CUSTOM",
          imageUrl: imageUrl.trim() || null,
          whyNeededNote: whyNeeded.trim(),
          tripTags: tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });
      if (!result.ok) {
        setError(result.error || "Check fields & valid URLs.");
        return;
      }
      onCreated();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <h3 className="font-serif text-base font-medium text-stone-900">
            Add Custom One-Bag Gear Item
          </h3>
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
            <label className="font-medium text-stone-700">Product URL (Optional Auto-Fill)</label>
            <div className="mt-1 flex gap-1.5">
              <input
                type="url"
                value={purchaseUrl}
                onChange={(e) => setPurchaseUrl(e.target.value)}
                placeholder="https://www.decathlon.nl/..."
                className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={fetchingMeta || !purchaseUrl.trim()}
                onClick={handleFetchMeta}
                className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {fetchingMeta ? "..." : "Fetch"}
              </button>
            </div>
          </div>

          <div>
            <label className="font-medium text-stone-700">Item Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ultralight dry-sack liner 35L"
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="font-medium text-stone-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GearCategoryValue)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="BAG_SYSTEM">Bag System</option>
                <option value="FOOTWEAR_CLOTHING">Footwear &amp; Clothing</option>
                <option value="HOSTEL_EXPEDITION">Hostel &amp; Expedition</option>
                <option value="ELECTRONICS">Electronics &amp; Power</option>
                <option value="HEALTH_TOILETRIES">Health &amp; Toiletries</option>
                <option value="FINANCE_DOCS">Finance &amp; Docs</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-stone-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GearStatusValue)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="TO_BUY">To Buy</option>
                <option value="ALREADY_OWNED">Already Owned</option>
                <option value="ORDERED">Ordered</option>
                <option value="PACKED">Packed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="font-medium text-stone-700">Vol (L)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700">Wt (g)</label>
              <input
                type="number"
                min="0"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700">Budget €</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={budgetPrice}
                onChange={(e) => setBudgetPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700">Mid €</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={midPrice}
                onChange={(e) => setMidPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="font-medium text-stone-700">Retailer</label>
              <input
                value={retailerName}
                onChange={(e) => setRetailerName(e.target.value)}
                placeholder="Decathlon NL"
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700">Trip Tags (comma-sep)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Rinjani, Komodo"
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="font-medium text-stone-700">Image URL / Upload</label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700">
                <Upload className="h-3 w-3" />
                {uploading ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUpload(f);
                  }}
                />
              </label>
            </div>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... or uploaded path"
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 font-mono text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={worn}
              onChange={(e) => setWorn(e.target.checked)}
              className="rounded border-stone-300"
            />
            Worn on transit days (excluded from in-bag weight &amp; volume)
          </label>

          <div>
            <label className="font-medium text-stone-700">Why Needed Note *</label>
            <textarea
              required
              rows={2}
              value={whyNeeded}
              onChange={(e) => setWhyNeeded(e.target.value)}
              placeholder="Tie to itinerary stop, weather, or airline weight rule..."
              className="mt-1 w-full rounded-xl border border-stone-200 p-2.5 text-xs"
            />
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              {submitting ? "Saving..." : "Add to One-Bag Kit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
