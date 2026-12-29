"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Backpack,
  Ban,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  ExternalLink,
  ImagePlus,
  Laptop,
  LayoutGrid,
  Link2,
  ListChecks,
  Loader2,
  Maximize2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { GearImageThumb } from "@/components/gear/GearImageThumb";
import { Card, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import { formatEur } from "@/lib/fx";
import {
  BAG_CAPACITY_LITERS,
  computeGearTelemetry,
  GEAR_CATEGORY_META,
  GEAR_LINK_STATUS_META,
  GEAR_STATUS_META,
  parseGearTags,
  resolveGearUnitPriceEur,
  type GearCategoryValue,
  type GearLinkStatusValue,
  type GearStatusValue,
  type GearTierValue,
} from "@/lib/gear";
import type { getGearData } from "@/server/services/gear";

type GearPageData = Awaited<ReturnType<typeof getGearData>>;
type GearItemRow = GearPageData["items"][number];

const CATEGORY_TABS = [
  { id: "ALL", label: "All Kit" },
  { id: "BAG_SYSTEM", label: "Bag System" },
  { id: "FOOTWEAR_CLOTHING", label: "Footwear & Clothing" },
  { id: "HOSTEL_EXPEDITION", label: "Hostel & Expedition" },
  { id: "ELECTRONICS", label: "Electronics" },
  { id: "HEALTH_FINANCE", label: "Health & Finance" },
] as const;

type CategoryTabId = (typeof CATEGORY_TABS)[number]["id"];

/**
 * Interactive One-Bag Gear, Packing & Shopping Manager (`/gear`) with live 40L / weight telemetry,
 * airline cabin threshold markers, SSRF-safe product metadata fetching, local uploads, and Leave-at-Home rules.
 */
export function GearClient({ data }: { data: GearPageData }) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [pricingTier, setPricingTier] = useState<"BUDGET" | "MID_RANGE">("BUDGET");
  const [includeLaptop, setIncludeLaptop] = useState(false);
  const [categoryTab, setCategoryTab] = useState<CategoryTabId>("ALL");
  const [toBuyOnly, setToBuyOnly] = useState(false);
  const [wornOnly, setWornOnly] = useState(false);
  const [missingMediaOnly, setMissingMediaOnly] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [exclusionsOpen, setExclusionsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);
  const [guideZoomOpen, setGuideZoomOpen] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedEditId, setExpandedEditId] = useState<string | null>(null);
  const [cloningStarter, setCloningStarter] = useState(false);

  // Inline drafts per item
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        actualPaidEur: string;
        estimatedWeightGrams: string;
        estimatedVolumeLiters: string;
        quantity: string;
        selectedTier: GearTierValue;
        notes: string;
      }
    >
  >({});

  // Media / Link modal state
  const [mediaItem, setMediaItem] = useState<GearItemRow | null>(null);
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaAltUrlInput, setMediaAltUrlInput] = useState("");
  const [mediaRetailerInput, setMediaRetailerInput] = useState("");
  const [mediaImageInput, setMediaImageInput] = useState("");
  const [mediaLinkStatus, setMediaLinkStatus] =
    useState<GearLinkStatusValue>("RETAILER_SEARCH_LINK");
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [mediaMessage, setMediaMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Add Gear modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<GearCategoryValue>("HOSTEL_EXPEDITION");
  const [newStatus, setNewStatus] = useState<GearStatusValue>("TO_BUY");
  const [newWorn, setNewWorn] = useState(false);
  const [newVolume, setNewVolume] = useState("0.5");
  const [newWeight, setNewWeight] = useState("150");
  const [newBudgetPrice, setNewBudgetPrice] = useState("20");
  const [newMidPrice, setNewMidPrice] = useState("35");
  const [newPurchaseUrl, setNewPurchaseUrl] = useState("");
  const [newRetailerName, setNewRetailerName] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newWhyNeeded, setNewWhyNeeded] = useState("");
  const [newTagsText, setNewTagsText] = useState("");
  const [addingItem, setAddingItem] = useState(false);
  const [addFetchingMeta, setAddFetchingMeta] = useState(false);
  const [addUploading, setAddUploading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const telemetry = computeGearTelemetry(data.items, {
    includeLaptop,
    pricingTier,
  });

  const volumePct = Math.min(100, (telemetry.inBagVolumeLiters / BAG_CAPACITY_LITERS) * 100);
  const weightScaleMaxKg = 12.0;
  const weightPct = Math.min(100, (telemetry.inBagWeightKg / weightScaleMaxKg) * 100);

  const filteredItems = data.items.filter((item) => {
    if (categoryTab === "HEALTH_FINANCE") {
      if (item.category !== "HEALTH_TOILETRIES" && item.category !== "FINANCE_DOCS") {
        return false;
      }
    } else if (categoryTab !== "ALL" && item.category !== categoryTab) {
      return false;
    }
    if (toBuyOnly && item.status !== "TO_BUY") return false;
    if (wornOnly && !item.wornOnTransit) return false;
    if (missingMediaOnly && item.imageUrl && item.linkStatus === "VERIFIED_PRODUCT_URL") {
      return false;
    }
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      const hay = `${item.name} ${item.whyNeededNote} ${item.retailerName ?? ""} ${item.tripTags}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  function getItemDraft(item: GearItemRow) {
    return (
      drafts[item.id] ?? {
        actualPaidEur: item.actualPaidEur != null ? String(item.actualPaidEur) : "",
        estimatedWeightGrams: String(item.estimatedWeightGrams),
        estimatedVolumeLiters: String(item.estimatedVolumeLiters),
        quantity: String(item.quantity),
        selectedTier: item.selectedTier as GearTierValue,
        notes: item.notes ?? "",
      }
    );
  }

  async function patchGear(
    id: string,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    setBusyId(id);
    try {
      const res = await fetch(withBasePath(`/api/gear/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.refresh();
        return true;
      }
      return false;
    } catch (error: unknown) {
      console.error("Failed to update gear item:", error);
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function cyclePackedStatus(item: GearItemRow): Promise<void> {
    const nextStatus: GearStatusValue =
      item.status === "TO_BUY"
        ? "ORDERED"
        : item.status === "ORDERED"
          ? "PACKED"
          : item.status === "ALREADY_OWNED"
            ? "PACKED"
            : "TO_BUY";
    await patchGear(item.id, { status: nextStatus });
  }

  async function saveInlineDetails(item: GearItemRow): Promise<void> {
    const d = getItemDraft(item);
    await patchGear(item.id, {
      actualPaidEur: d.actualPaidEur.trim() ? Number(d.actualPaidEur) : null,
      estimatedWeightGrams: Math.max(0, Math.round(Number(d.estimatedWeightGrams) || 0)),
      estimatedVolumeLiters: Math.max(0, Number(d.estimatedVolumeLiters) || 0),
      quantity: Math.max(1, Math.round(Number(d.quantity) || 1)),
      selectedTier: d.selectedTier,
      notes: d.notes.trim() || null,
    });
    setExpandedEditId(null);
  }

  async function handleDeleteItem(item: GearItemRow): Promise<void> {
    setBusyId(item.id);
    try {
      const res = await fetch(withBasePath(`/api/gear/${item.id}`), { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to delete gear item:", error);
    } finally {
      setBusyId(null);
    }
  }

  function openMediaModal(item: GearItemRow): void {
    setMediaItem(item);
    setMediaUrlInput(item.purchaseUrl ?? "");
    setMediaAltUrlInput(item.altPurchaseUrl ?? "");
    setMediaRetailerInput(item.retailerName ?? "");
    setMediaImageInput(item.imageUrl ?? "");
    setMediaLinkStatus(item.linkStatus as GearLinkStatusValue);
    setMediaMessage(null);
  }

  async function runMetadataFetch(
    urlToFetch: string,
    onResult: (meta: {
      title: string | null;
      imageUrl: string | null;
      retailerName: string;
    }) => void,
    setBusy: (b: boolean) => void,
    setStatusMsg: (m: { ok: boolean; text: string } | null) => void,
  ): Promise<void> {
    if (!urlToFetch.trim()) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(withBasePath("/api/gear/fetch-metadata"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlToFetch.trim() }),
      });
      const json = (await res.json()) as {
        title?: string | null;
        imageUrl?: string | null;
        retailerName?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatusMsg({ ok: false, text: json.error ?? "Could not inspect product URL" });
        return;
      }
      onResult({
        title: json.title ?? null,
        imageUrl: json.imageUrl ?? null,
        retailerName: json.retailerName ?? "",
      });
      setStatusMsg({
        ok: true,
        text: json.imageUrl
          ? `Fetched Open Graph photo & retailer (${json.retailerName ?? "retailer"}).`
          : `Detected retailer (${json.retailerName ?? "retailer"}), but no og:image found—upload or paste an image URL below.`,
      });
    } catch (error: unknown) {
      console.error("Metadata fetch failed:", error);
      setStatusMsg({ ok: false, text: "Network error fetching product metadata" });
    } finally {
      setBusy(false);
    }
  }

  async function runLocalUpload(
    file: File,
    onUploaded: (imageUrl: string) => void,
    setBusy: (b: boolean) => void,
    setMsg: (m: { ok: boolean; text: string } | null) => void,
  ): Promise<void> {
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(withBasePath("/api/gear/upload"), { method: "POST", body: fd });
      const json = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !json.imageUrl) {
        setMsg({ ok: false, text: json.error ?? "Upload failed" });
        return;
      }
      onUploaded(json.imageUrl);
      setMsg({ ok: true, text: "Uploaded product photo to local storage." });
    } catch (error: unknown) {
      console.error("Image upload error:", error);
      setMsg({ ok: false, text: "Upload network error" });
    } finally {
      setBusy(false);
    }
  }

  async function saveMediaModal(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!mediaItem) return;
    const ok = await patchGear(mediaItem.id, {
      purchaseUrl: mediaUrlInput.trim() || null,
      altPurchaseUrl: mediaAltUrlInput.trim() || null,
      retailerName: mediaRetailerInput.trim() || null,
      imageUrl: mediaImageInput.trim() || null,
      linkStatus: mediaLinkStatus,
    });
    if (ok) {
      setMediaItem(null);
    } else {
      setMediaMessage({ ok: false, text: "Please check that URLs start with https:// or http://." });
    }
  }

  async function handleCreateGear(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newName.trim() || !newWhyNeeded.trim()) return;
    setAddingItem(true);
    setAddError(null);
    try {
      const res = await fetch(withBasePath("/api/gear"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          status: newStatus,
          selectedTier: pricingTier,
          quantity: 1,
          wornOnTransit: newWorn,
          estimatedVolumeLiters: Number(newVolume) || 0,
          estimatedWeightGrams: Math.round(Number(newWeight) || 0),
          budgetPriceEur: Number(newBudgetPrice) || 0,
          midRangePriceEur: Number(newMidPrice) || Number(newBudgetPrice) || 0,
          retailerName: newRetailerName.trim() || null,
          purchaseUrl: newPurchaseUrl.trim() || null,
          linkStatus: newPurchaseUrl.trim() ? "VERIFIED_PRODUCT_URL" : "USER_CUSTOM",
          imageUrl: newImageUrl.trim() || null,
          whyNeededNote: newWhyNeeded.trim(),
          tripTags: newTagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: unknown };
        setAddError(typeof json.error === "string" ? json.error : "Check fields & valid URLs.");
        return;
      }
      setAddModalOpen(false);
      setNewName("");
      setNewWhyNeeded("");
      setNewPurchaseUrl("");
      setNewRetailerName("");
      setNewImageUrl("");
      setNewTagsText("");
      router.refresh();
    } catch (error: unknown) {
      console.error("Failed to create gear item:", error);
      setAddError("Network error saving gear item.");
    } finally {
      setAddingItem(false);
    }
  }

  async function handleCloneStarterKit(): Promise<void> {
    setCloningStarter(true);
    try {
      const res = await fetch(withBasePath("/api/gear/clone-starter"), { method: "POST" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to clone 40L starter kit:", error);
    } finally {
      setCloningStarter(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${data.activeTrip.title} — One-Bag Gear & Packing`}
        subtitle="40L clamshell capacity tracker, low-cost carrier weight limits (AirAsia 7 kg / Scoot 10 kg), Decathlon vs. Bever budget strip, and offline-safe local uploads."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-stone-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  viewMode === "grid" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  viewMode === "table" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" /> Table
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Gear Item
            </button>
          </div>
        }
      />

      {/* A. LIVE ONE-BAG TELEMETRY HEADER */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1. Volume Gauge */}
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
              In-Bag Volume (40L Max)
            </span>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                telemetry.volumeState === "OVER"
                  ? "bg-rose-100 text-rose-800"
                  : telemetry.volumeState === "WARN"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {telemetry.spareVolumeLiters >= 0
                ? `${telemetry.spareVolumeLiters.toFixed(1)} L spare`
                : `${Math.abs(telemetry.spareVolumeLiters).toFixed(1)} L OVER`}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-stone-900">
              {telemetry.inBagVolumeLiters.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-stone-600">/ 40.0 L</span>
          </div>
          <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              style={{ width: `${volumePct}%` }}
              className={`h-full rounded-full transition-all ${
                telemetry.volumeState === "OVER"
                  ? "bg-rose-600"
                  : telemetry.volumeState === "WARN"
                    ? "bg-amber-500"
                    : "bg-emerald-600"
              }`}
            />
            <span
              title="36 L warning threshold"
              style={{ left: "90%" }}
              className="absolute inset-y-0 w-px bg-stone-400"
            />
          </div>
          <p className="mt-2 text-xs text-stone-600">
            Excludes {telemetry.wornVolumeLiters.toFixed(1)} L worn on transit (trail runners + long
            pants).
          </p>
        </Card>

        {/* 2. Weight Gauge + Airline Thresholds + Laptop Toggle */}
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
              In-Bag Weight Gauge
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700 hover:bg-stone-100">
              <input
                type="checkbox"
                checked={includeLaptop}
                onChange={(e) => setIncludeLaptop(e.target.checked)}
                className="rounded border-stone-300"
              />
              <Laptop className="h-3 w-3" />
              <span>Laptop (+1.65 kg / +2.5 L)</span>
            </label>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-stone-900">
              {telemetry.inBagWeightKg.toFixed(2)} kg
            </span>
            <span className="font-mono text-xs text-stone-600">
              ({telemetry.inBagWeightGrams.toLocaleString()} g)
            </span>
          </div>

          {/* Weight Bar with 7.0 kg, 9.5 kg, 10.0 kg threshold hairlines */}
          <div className="relative mt-2.5 h-2.5 w-full rounded-full bg-stone-100">
            <div
              style={{ width: `${weightPct}%` }}
              className={`h-full rounded-full transition-all ${
                telemetry.exceedsScootLimit
                  ? "bg-rose-600"
                  : telemetry.exceedsTargetRange
                    ? "bg-amber-500"
                    : "bg-stone-900"
              }`}
            />
            {[
              { kg: 7.0, label: "7.0 kg AirAsia cabin" },
              { kg: 9.5, label: "9.5 kg Target max (+€37 checked trigger)" },
              { kg: 10.0, label: "10.0 kg Scoot / Firefly limit" },
            ].map((marker) => (
              <span
                key={marker.kg}
                title={marker.label}
                style={{ left: `${(marker.kg / weightScaleMaxKg) * 100}%` }}
                className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-stone-500/80"
              />
            ))}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
            <span className={telemetry.exceedsAirAsiaCabin ? "text-amber-800" : "text-emerald-700"}>
              7.0 kg AirAsia {telemetry.exceedsAirAsiaCabin ? "(over cabin)" : "(OK)"}
            </span>
            <span className={telemetry.exceedsTargetRange ? "text-rose-700 font-semibold" : "text-stone-600"}>
              8.5–9.5 kg Target
              {telemetry.exceedsTargetRange ? " (+€37 LCC checked-bag trigger)" : ""}
            </span>
            <span className={telemetry.exceedsScootLimit ? "text-rose-700 font-semibold" : "text-emerald-700"}>
              10.0 kg Scoot/Firefly {telemetry.exceedsScootLimit ? "(OVER)" : "(OK)"}
            </span>
          </div>
        </Card>

        {/* 3. Gear Cost Strip */}
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
              Gear Shopping Cost
            </span>
            <div className="flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 font-mono text-xs">
              <button
                type="button"
                onClick={() => setPricingTier("BUDGET")}
                className={`rounded-md px-2 py-0.5 font-medium ${
                  pricingTier === "BUDGET" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                Budget
              </button>
              <button
                type="button"
                onClick={() => setPricingTier("MID_RANGE")}
                className={`rounded-md px-2 py-0.5 font-medium ${
                  pricingTier === "MID_RANGE" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                Mid-Range
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2">
            <div>
              <p className="text-xs text-stone-600">Still to Buy</p>
              <p className="font-mono text-base font-semibold text-amber-800">
                {formatEur(telemetry.stillToBuyEur)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-600">Owned Saved</p>
              <p className="font-mono text-base font-semibold text-emerald-700">
                {formatEur(telemetry.alreadyOwnedSavingsEur)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-600">Actual Paid</p>
              <p className="font-mono text-base font-semibold text-stone-900">
                {formatEur(telemetry.actualPaidEur)}
              </p>
            </div>
          </div>

          <p className="mt-2 text-xs text-stone-600">
            Packed {telemetry.packedCount}/{telemetry.totalCount} · Airalo eSIM (€63.88) excluded so
            it never double-counts.
          </p>
        </Card>
      </div>

      {/* Visual One-Bag Flat-Lay Packing Guide */}
      <Card className="overflow-hidden border-l-4 border-l-amber-600">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-serif text-base font-semibold text-stone-950">
              Visual One-Bag Flat-Lay Guide (40L Complete Kit)
            </h2>
            <p className="text-xs text-stone-700">
              Row 1: Bag &amp; Cubes · Row 2: Footwear &amp; Tops · Row 3: Bottoms &amp; Layers · Row 4: Sleep &amp; Water · Row 5: Tech, ≤100 ml Toiletries &amp; Docs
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

      {/* Empty State for non-SEA imported tours */}
      {data.items.length === 0 ? (
        <Card className="p-8 text-center">
          <Backpack className="mx-auto h-10 w-10 text-stone-400" />
          <h2 className="mt-3 font-serif text-lg font-medium text-stone-900">
            No Gear Items on &ldquo;{data.activeTrip.title}&rdquo; Yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-stone-600">
            Clone the audited 29-item 40L One-Bag Starter Kit (30.1 L · 7.14 kg) or add custom gear
            items for this tour.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              disabled={cloningStarter}
              onClick={handleCloneStarterKit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              {cloningStarter
                ? "Loading 40L Kit..."
                : "Load Flagship 40L Starter Kit (29 items)"}
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add Custom Item
            </button>
          </div>
        </Card>
      ) : (
        <>
          {/* B. CATEGORY & QUICK FILTERS */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCategoryTab(t.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      categoryTab === t.id
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter Rinjani, Sleeper #9, puffer..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs text-stone-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setToBuyOnly((p) => !p)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  toBuyOnly
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-stone-200 bg-white text-stone-600"
                }`}
              >
                To Buy Only ({telemetry.toBuyCount})
              </button>
              <button
                type="button"
                onClick={() => setWornOnly((p) => !p)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  wornOnly
                    ? "border-sky-400 bg-sky-50 text-sky-900"
                    : "border-stone-200 bg-white text-stone-600"
                }`}
              >
                Worn on Transit ({data.items.filter((i) => i.wornOnTransit).length})
              </button>
              <button
                type="button"
                onClick={() => setMissingMediaOnly((p) => !p)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  missingMediaOnly
                    ? "border-stone-900 bg-stone-800 text-white"
                    : "border-stone-200 bg-white text-stone-600"
                }`}
              >
                Missing Photo / Unverified URL
              </button>
              <span className="ml-auto font-mono text-xs text-stone-600">
                Showing {filteredItems.length} of {data.items.length} items
              </span>
            </div>
          </div>

          {/* VIEW 1: VISUAL CARD GRID */}
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => {
                const catMeta = GEAR_CATEGORY_META[item.category as GearCategoryValue];
                const statusMeta = GEAR_STATUS_META[item.status as GearStatusValue];
                const linkMeta = GEAR_LINK_STATUS_META[item.linkStatus as GearLinkStatusValue];
                const tags = parseGearTags(item.tripTags);
                const unitPrice = resolveGearUnitPriceEur(item, pricingTier);
                const isEditing = expandedEditId === item.id;
                const d = getItemDraft(item);

                return (
                  <Card key={item.id} className="flex flex-col justify-between p-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => openMediaModal(item)}
                          title="Attach / Update Product Link & Image"
                          className="group relative shrink-0"
                        >
                          <GearImageThumb
                            imageUrl={item.imageUrl}
                            name={item.name}
                            category={item.category}
                            className="h-20 w-20"
                          />
                          <span className="absolute inset-x-1 bottom-1 hidden items-center justify-center gap-0.5 rounded bg-stone-950/80 py-0.5 text-xs font-medium text-white group-hover:flex">
                            <ImagePlus className="h-2.5 w-2.5" /> Photo
                          </span>
                        </button>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 text-xs font-medium ${catMeta.badgeClass}`}
                            >
                              {catMeta.shortLabel}
                            </span>
                            {item.includedInMainBudget ? (
                              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">
                                In Main Budget
                              </span>
                            ) : null}
                            {item.wornOnTransit ? (
                              <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-xs font-medium text-sky-800">
                                Worn on Transit
                              </span>
                            ) : null}
                          </div>

                          <h3 className="text-sm font-semibold leading-snug text-stone-900">
                            {item.name}
                          </h3>

                          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-stone-600">
                            <span>{item.estimatedVolumeLiters} L</span>
                            <span>·</span>
                            <span>{item.estimatedWeightGrams} g</span>
                            <span>·</span>
                            <span className="font-semibold text-stone-900">
                              {formatEur(unitPrice * item.quantity)}
                            </span>
                            {item.actualPaidEur != null ? (
                              <span className="text-emerald-700">
                                (Paid {formatEur(item.actualPaidEur)})
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-stone-600">
                        {item.whyNeededNote}
                      </p>

                      {tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {tags.map((tag) => (
                            <span
                              key={`${item.id}-${tag}`}
                              className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-xs text-stone-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {item.notes ? (
                        <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs text-amber-900">
                          {item.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 space-y-2.5 border-t border-stone-100 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <select
                          aria-label={`Status for ${item.name}`}
                          disabled={busyId === item.id}
                          value={item.status}
                          onChange={(e) => patchGear(item.id, { status: e.target.value })}
                          className={`rounded-lg border px-2 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                        >
                          <option value="TO_BUY">To Buy</option>
                          <option value="ALREADY_OWNED">Already Owned</option>
                          <option value="ORDERED">Ordered</option>
                          <option value="PACKED">Packed</option>
                        </select>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() =>
                              patchGear(item.id, { wornOnTransit: !item.wornOnTransit })
                            }
                            className={`rounded-lg border px-2 py-1 text-xs font-medium ${
                              item.wornOnTransit
                                ? "border-sky-300 bg-sky-50 text-sky-900"
                                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                            }`}
                          >
                            {item.wornOnTransit ? "Worn" : "In Bag"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedEditId(isEditing ? null : item.id)
                            }
                            className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:bg-stone-50"
                            title="Edit specs & paid price"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openMediaModal(item)}
                            className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:bg-stone-50"
                            title="Attach / Update Product Link & Image"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.purchaseUrl ? (
                            <a
                              href={item.purchaseUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-stone-800 hover:underline"
                            >
                              {item.retailerName || "Shop"}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-stone-400">No link attached</span>
                          )}
                          {item.altPurchaseUrl ? (
                            <a
                              href={item.altPurchaseUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-stone-600 hover:text-stone-900 hover:underline"
                            >
                              · Alt
                            </a>
                          ) : null}
                        </div>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-xs ${linkMeta.badgeClass}`}
                        >
                          {linkMeta.label}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-stone-600">
                              Actual Paid (€)
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={d.actualPaidEur}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, actualPaidEur: e.target.value },
                                  }))
                                }
                                className="mt-0.5 w-full rounded border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                              />
                            </label>
                            <label className="text-xs text-stone-600">
                              Qty
                              <input
                                type="number"
                                min="1"
                                max="20"
                                value={d.quantity}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, quantity: e.target.value },
                                  }))
                                }
                                className="mt-0.5 w-full rounded border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                              />
                            </label>
                            <label className="text-xs text-stone-600">
                              Weight (g)
                              <input
                                type="number"
                                min="0"
                                value={d.estimatedWeightGrams}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, estimatedWeightGrams: e.target.value },
                                  }))
                                }
                                className="mt-0.5 w-full rounded border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                              />
                            </label>
                            <label className="text-xs text-stone-600">
                              Volume (L)
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                value={d.estimatedVolumeLiters}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...d, estimatedVolumeLiters: e.target.value },
                                  }))
                                }
                                className="mt-0.5 w-full rounded border border-stone-200 bg-white px-2 py-1 font-mono text-xs"
                              />
                            </label>
                          </div>
                          <label className="block text-xs text-stone-600">
                            Personal Note
                            <input
                              value={d.notes}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: { ...d, notes: e.target.value },
                                }))
                              }
                              placeholder="Model chosen, size, locker note..."
                              className="mt-0.5 w-full rounded border border-stone-200 bg-white px-2 py-1 text-xs"
                            />
                          </label>
                          <div className="flex items-center justify-between pt-1">
                            {item.isUserCreated ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                              >
                                <Trash2 className="h-3 w-3" /> Delete
                              </button>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => saveInlineDetails(item)}
                              className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-white hover:bg-stone-800"
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* VIEW 2: COMPACT PACKING TABLE */
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-600">
                    <tr>
                      <th className="px-3 py-2.5">Cycle</th>
                      <th className="px-3 py-2.5">Gear Item</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-center">Transit</th>
                      <th className="px-3 py-2.5 text-right">Vol / Wt</th>
                      <th className="px-3 py-2.5 text-right">
                        {pricingTier === "MID_RANGE" ? "Mid €" : "Budget €"}
                      </th>
                      <th className="px-3 py-2.5 text-right">Shop &amp; Media</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredItems.map((item) => {
                      const unitPrice = resolveGearUnitPriceEur(item, pricingTier);
                      const linkMeta =
                        GEAR_LINK_STATUS_META[item.linkStatus as GearLinkStatusValue];
                      return (
                        <tr key={item.id} className="hover:bg-stone-50/70">
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => cyclePackedStatus(item)}
                              title="Cycle TO_BUY → ORDERED → PACKED"
                              className={`flex h-5 w-5 items-center justify-center rounded border ${
                                item.status === "PACKED"
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : item.status === "ORDERED"
                                    ? "border-sky-500 bg-sky-50 text-sky-700"
                                    : "border-stone-300 bg-white text-stone-400 hover:border-stone-500"
                              }`}
                            >
                              {item.status === "PACKED" ? <Check className="h-3 w-3" /> : null}
                            </button>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-stone-900">
                              {item.name}
                              {item.includedInMainBudget ? (
                                <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">
                                  In Main Budget
                                </span>
                              ) : null}
                            </div>
                            <div className="line-clamp-1 text-xs text-stone-600">
                              {item.whyNeededNote}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              aria-label={`Table status for ${item.name}`}
                              value={item.status}
                              onChange={(e) => patchGear(item.id, { status: e.target.value })}
                              className="rounded border border-stone-200 bg-white px-2 py-1 text-xs"
                            >
                              <option value="TO_BUY">To Buy</option>
                              <option value="ALREADY_OWNED">Owned</option>
                              <option value="ORDERED">Ordered</option>
                              <option value="PACKED">Packed</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                patchGear(item.id, { wornOnTransit: !item.wornOnTransit })
                              }
                              className={`rounded border px-2 py-0.5 text-xs font-medium ${
                                item.wornOnTransit
                                  ? "border-sky-300 bg-sky-50 text-sky-900"
                                  : "border-stone-200 bg-white text-stone-600"
                              }`}
                            >
                              {item.wornOnTransit ? "Worn" : "Bag"}
                            </button>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs text-stone-700">
                            {item.estimatedVolumeLiters} L · {item.estimatedWeightGrams} g
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-stone-900">
                            {formatEur(unitPrice * item.quantity)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {item.purchaseUrl ? (
                                <a
                                  href={item.purchaseUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={linkMeta.label}
                                  className="inline-flex items-center gap-0.5 rounded border border-stone-200 bg-white px-2 py-0.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
                                >
                                  {item.retailerName || "Link"}
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => openMediaModal(item)}
                                className="rounded border border-stone-200 bg-white p-1 text-stone-600 hover:bg-stone-50"
                                title="Attach link / image"
                              >
                                <Link2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {/* C. COLLAPSIBLE "WHAT NOT TO BUY (LEAVE AT HOME)" REFERENCE DRAWER */}
      <Card className="overflow-hidden">
        <button
          type="button"
          onClick={() => setExclusionsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-stone-50/70"
        >
          <div className="flex items-center gap-2.5">
            <Ban className="h-4 w-4 text-rose-600" />
            <div>
              <h2 className="font-serif text-base font-medium text-stone-900">
                What NOT to Buy (Leave at Home) — {data.exclusions.length} Anti-Overpacking Rules
              </h2>
              <p className="text-xs text-stone-600">
                Guardrails protecting your 40L cabin fit and 7–9.5 kg low-cost-carrier targets.
              </p>
            </div>
          </div>
          {exclusionsOpen ? (
            <ChevronDown className="h-4 w-4 text-stone-600" />
          ) : (
            <ChevronRight className="h-4 w-4 text-stone-600" />
          )}
        </button>

        {exclusionsOpen ? (
          <div className="grid grid-cols-1 gap-3 border-t border-stone-200 bg-stone-50/60 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.exclusions.map((ex) => (
              <div
                key={ex.id}
                className="rounded-xl border border-rose-200/80 bg-white p-3.5 text-xs"
              >
                <div className="flex items-center gap-1.5 font-semibold text-rose-800">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{ex.itemName}</span>
                </div>
                <p className="mt-1.5 text-stone-600">{ex.reason}</p>
                <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-900">
                  Instead: {ex.insteadUse}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      {/* MODAL 1: ATTACH / UPDATE PRODUCT LINK & IMAGE */}
      {mediaItem ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
          onClick={() => setMediaItem(null)}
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
                <p className="text-xs text-stone-600">{mediaItem.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setMediaItem(null)}
                className="rounded-md p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveMediaModal} className="mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <GearImageThumb
                  imageUrl={mediaImageInput || null}
                  name={mediaItem.name}
                  category={mediaItem.category}
                  className="h-20 w-20 shrink-0"
                />
                <div className="flex-1 space-y-2">
                  <label className="block font-medium text-stone-700">
                    Product URL (auto-fetches og:image &amp; retailer)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={mediaUrlInput}
                      onChange={(e) => setMediaUrlInput(e.target.value)}
                      placeholder="https://www.decathlon.nl/p/..."
                      className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={fetchingMeta || !mediaUrlInput.trim()}
                      onClick={() =>
                        runMetadataFetch(
                          mediaUrlInput,
                          (meta) => {
                            if (meta.imageUrl) setMediaImageInput(meta.imageUrl);
                            if (meta.retailerName) setMediaRetailerInput(meta.retailerName);
                            setMediaLinkStatus("VERIFIED_PRODUCT_URL");
                          },
                          setFetchingMeta,
                          setMediaMessage,
                        )
                      }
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
                    value={mediaRetailerInput}
                    onChange={(e) => setMediaRetailerInput(e.target.value)}
                    placeholder="Decathlon NL / Bever"
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-stone-700">Link Verification Tag</label>
                  <select
                    value={mediaLinkStatus}
                    onChange={(e) => setMediaLinkStatus(e.target.value as GearLinkStatusValue)}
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
                  value={mediaAltUrlInput}
                  onChange={(e) => setMediaAltUrlInput(e.target.value)}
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
                        if (f) {
                          void runLocalUpload(
                            f,
                            (url) => setMediaImageInput(url),
                            setUploadingImage,
                            setMediaMessage,
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  value={mediaImageInput}
                  onChange={(e) => setMediaImageInput(e.target.value)}
                  placeholder="https://... or /api/gear/uploads/..."
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 font-mono text-xs"
                />
              </div>

              {mediaMessage ? (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    mediaMessage.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-900"
                  }`}
                >
                  {mediaMessage.text}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMediaItem(null)}
                  className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === mediaItem.id}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  Save Link &amp; Image
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL 2: + ADD GEAR ITEM */}
      {addModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
          onClick={() => setAddModalOpen(false)}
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
                onClick={() => setAddModalOpen(false)}
                className="rounded-md p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGear} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-medium text-stone-700">Product URL (Optional Auto-Fill)</label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="url"
                    value={newPurchaseUrl}
                    onChange={(e) => setNewPurchaseUrl(e.target.value)}
                    placeholder="https://www.decathlon.nl/..."
                    className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={addFetchingMeta || !newPurchaseUrl.trim()}
                    onClick={() =>
                      runMetadataFetch(
                        newPurchaseUrl,
                        (meta) => {
                          if (meta.title && !newName.trim()) setNewName(meta.title);
                          if (meta.imageUrl) setNewImageUrl(meta.imageUrl);
                          if (meta.retailerName) setNewRetailerName(meta.retailerName);
                        },
                        setAddFetchingMeta,
                        (msg) => setAddError(msg && !msg.ok ? msg.text : null),
                      )
                    }
                    className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {addFetchingMeta ? "..." : "Fetch"}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-medium text-stone-700">Item Name *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. ultralight dry-sack liner 35L"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-medium text-stone-700">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as GearCategoryValue)}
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
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as GearStatusValue)}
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
                    value={newVolume}
                    onChange={(e) => setNewVolume(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-stone-700">Wt (g)</label>
                  <input
                    type="number"
                    min="0"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-stone-700">Budget €</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newBudgetPrice}
                    onChange={(e) => setNewBudgetPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-stone-700">Mid €</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newMidPrice}
                    onChange={(e) => setNewMidPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-medium text-stone-700">Retailer</label>
                  <input
                    value={newRetailerName}
                    onChange={(e) => setNewRetailerName(e.target.value)}
                    placeholder="Decathlon NL"
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-stone-700">Trip Tags (comma-sep)</label>
                  <input
                    value={newTagsText}
                    onChange={(e) => setNewTagsText(e.target.value)}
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
                    {addUploading ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void runLocalUpload(
                            f,
                            (url) => setNewImageUrl(url),
                            setAddUploading,
                            (msg) => setAddError(msg && !msg.ok ? msg.text : null),
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://... or uploaded path"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-1.5 font-mono text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-stone-700">
                <input
                  type="checkbox"
                  checked={newWorn}
                  onChange={(e) => setNewWorn(e.target.checked)}
                  className="rounded border-stone-300"
                />
                Worn on transit days (excluded from in-bag weight &amp; volume)
              </label>

              <div>
                <label className="font-medium text-stone-700">Why Needed Note *</label>
                <textarea
                  required
                  rows={2}
                  value={newWhyNeeded}
                  onChange={(e) => setNewWhyNeeded(e.target.value)}
                  placeholder="Tie to itinerary stop, weather, or airline weight rule..."
                  className="mt-1 w-full rounded-xl border border-stone-200 p-2.5 text-xs"
                />
              </div>

              {addError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                  {addError}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingItem}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                >
                  {addingItem ? "Saving..." : "Add to One-Bag Kit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
