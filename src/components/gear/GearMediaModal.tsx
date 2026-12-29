"use client";

import { useState } from "react";
import { Loader2, Sparkles, Upload, X } from "lucide-react";
import { GearImageThumb } from "@/components/gear/GearImageThumb";
import {
  fetchGearProductMetadata,
  uploadGearLocalImage,
  type GearActionStatus,
} from "@/components/gear/gear-media-helpers";
import type { GearLinkStatusValue } from "@/lib/gear";
import type { getGearData } from "@/server/services/gear";

type GearItemRow = Awaited<ReturnType<typeof getGearData>>["items"][number];

/**
 * Modal for attaching or updating a gear item's product URL, retailer label,
 * verification status, Open Graph image fetch, or local photo upload.
 */
export function GearMediaModal({
  item,
  busy,
  onClose,
  onSave,
}: {
  item: GearItemRow;
  busy: boolean;
  onClose: () => void;
  onSave: (id: string, payload: Record<string, unknown>) => Promise<boolean>;
}) {
  const [urlInput, setUrlInput] = useState(item.purchaseUrl ?? "");
  const [altUrlInput, setAltUrlInput] = useState(item.altPurchaseUrl ?? "");
  const [retailerInput, setRetailerInput] = useState(item.retailerName ?? "");
  const [imageInput, setImageInput] = useState(item.imageUrl ?? "");
  const [linkStatus, setLinkStatus] = useState<GearLinkStatusValue>(
    item.linkStatus as GearLinkStatusValue,
  );
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState<GearActionStatus | null>(null);

  async function handleFetchMetadata(): Promise<void> {
    if (!urlInput.trim()) return;
    setFetchingMeta(true);
    setMessage(null);
    try {
      const res = await fetchGearProductMetadata(urlInput);
      if (res.ok) {
        if (res.imageUrl) setImageInput(res.imageUrl);
        if (res.retailerName) setRetailerInput(res.retailerName);
        setLinkStatus("VERIFIED_PRODUCT_URL");
      }
      setMessage(res.status);
    } finally {
      setFetchingMeta(false);
    }
  }

  async function handleUpload(file: File): Promise<void> {
    setUploadingImage(true);
    setMessage(null);
    try {
      const res = await uploadGearLocalImage(file);
      if (res.ok && res.imageUrl) {
        setImageInput(res.imageUrl);
      }
      setMessage(res.status);
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const ok = await onSave(item.id, {
      purchaseUrl: urlInput.trim() || null,
      altPurchaseUrl: altUrlInput.trim() || null,
      retailerName: retailerInput.trim() || null,
      imageUrl: imageInput.trim() || null,
      linkStatus,
    });
    if (ok) {
      onClose();
    } else {
      setMessage({ ok: false, text: "Please check that URLs start with https:// or http://." });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-stone-200 pb-3">
          <div>
            <h3 className="font-serif text-base font-medium text-stone-900">
              Attach Product Link &amp; Image
            </h3>
            <p className="text-xs text-stone-600">{item.name}</p>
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
          <div className="flex items-center gap-3">
            <GearImageThumb
              imageUrl={imageInput || null}
              name={item.name}
              category={item.category}
              className="h-20 w-20 shrink-0"
            />
            <div className="flex-1 space-y-2">
              <label className="block font-medium text-stone-700">
                Product URL (auto-fetches og:image &amp; retailer)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.decathlon.nl/p/..."
                  className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={fetchingMeta || !urlInput.trim()}
                  onClick={handleFetchMetadata}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {fetchingMeta ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  Fetch
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="font-medium text-stone-700">Retailer Label</label>
              <input
                value={retailerInput}
                onChange={(e) => setRetailerInput(e.target.value)}
                placeholder="Decathlon NL / Bever"
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-medium text-stone-700">Link Verification Tag</label>
              <select
                value={linkStatus}
                onChange={(e) => setLinkStatus(e.target.value as GearLinkStatusValue)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
              >
                <option value="VERIFIED_PRODUCT_URL">Verified Product URL</option>
                <option value="RETAILER_SEARCH_LINK">Retailer Search Link</option>
                <option value="USER_CUSTOM">User Custom</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-medium text-stone-700">Alt Product URL (optional)</label>
            <input
              type="url"
              value={altUrlInput}
              onChange={(e) => setAltUrlInput(e.target.value)}
              placeholder="https://www.bever.nl/..."
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="font-medium text-stone-700">
                Image URL (or upload local screenshot)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700 hover:bg-stone-100">
                <Upload className="h-3 w-3" />
                {uploadingImage ? "Uploading..." : "Upload Photo"}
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
              value={imageInput}
              onChange={(e) => setImageInput(e.target.value)}
              placeholder="https://... or /api/gear/uploads/..."
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 font-mono text-xs"
            />
          </div>

          {message ? (
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                message.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {message.text}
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
              disabled={busy}
              className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Save Link &amp; Image
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
