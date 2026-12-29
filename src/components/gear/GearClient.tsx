"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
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
  LayoutGrid,
  Link2,
  ListChecks,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { GearFlatlayGuide } from "@/components/gear/GearFlatlayGuide";
import { GearImageThumb } from "@/components/gear/GearImageThumb";
import { GearTelemetryHeader } from "@/components/gear/GearTelemetryHeader";
import { Card, PageHeader } from "@/components/ui/Primitives";
import { apiRequest } from "@/lib/api-client";
import { formatEur } from "@/lib/fx";
import {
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

const GearMediaModal = dynamic(
  () => import("@/components/gear/GearMediaModal").then((mod) => mod.GearMediaModal),
  { ssr: false },
);
const GearAddModal = dynamic(
  () => import("@/components/gear/GearAddModal").then((mod) => mod.GearAddModal),
  { ssr: false },
);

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
 * flat-lay packing guide, lazy-loaded metadata/upload modals, and Leave-at-Home rules.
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

  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedEditId, setExpandedEditId] = useState<string | null>(null);
  const [cloningStarter, setCloningStarter] = useState(false);
  const [mediaItem, setMediaItem] = useState<GearItemRow | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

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

  const telemetry = useMemo(
    () => computeGearTelemetry(data.items, { includeLaptop, pricingTier }),
    [data.items, includeLaptop, pricingTier],
  );

  const wornCount = useMemo(
    () => data.items.filter((i) => i.wornOnTransit).length,
    [data.items],
  );

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return data.items.filter((item) => {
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
      if (q) {
        const hay =
          `${item.name} ${item.whyNeededNote} ${item.retailerName ?? ""} ${item.tripTags}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.items, categoryTab, toBuyOnly, wornOnly, missingMediaOnly, searchText]);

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

  async function patchGear(id: string, payload: Record<string, unknown>): Promise<boolean> {
    setBusyId(id);
    try {
      const result = await apiRequest(`/api/gear/${id}`, {
        method: "PATCH",
        body: payload,
      });
      if (result.ok) {
        router.refresh();
        return true;
      }
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function cyclePackedStatus(item: GearItemRow): Promise<void> {
    const nextStatus: GearStatusValue =
      item.status === "TO_BUY"
        ? "ORDERED"
        : item.status === "ORDERED" || item.status === "ALREADY_OWNED"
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
      const result = await apiRequest(`/api/gear/${item.id}`, { method: "DELETE" });
      if (result.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCloneStarterKit(): Promise<void> {
    setCloningStarter(true);
    try {
      const result = await apiRequest("/api/gear/clone-starter", { method: "POST" });
      if (result.ok) router.refresh();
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
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add Gear Item
            </button>
          </div>
        }
      />

      <GearTelemetryHeader
        telemetry={telemetry}
        includeLaptop={includeLaptop}
        pricingTier={pricingTier}
        onToggleLaptop={setIncludeLaptop}
        onChangePricingTier={setPricingTier}
      />

      <GearFlatlayGuide />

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
                Worn on Transit ({wornCount})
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
                          onClick={() => setMediaItem(item)}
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

                      <p className="text-xs leading-relaxed text-stone-600">{item.whyNeededNote}</p>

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
                            onClick={() => setExpandedEditId(isEditing ? null : item.id)}
                            className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:bg-stone-50"
                            title="Edit specs & paid price"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMediaItem(item)}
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
                                onClick={() => setMediaItem(item)}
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

      {mediaItem ? (
        <GearMediaModal
          key={mediaItem.id}
          item={mediaItem}
          busy={busyId === mediaItem.id}
          onClose={() => setMediaItem(null)}
          onSave={patchGear}
        />
      ) : null}

      {addModalOpen ? (
        <GearAddModal
          defaultPricingTier={pricingTier}
          onClose={() => setAddModalOpen(false)}
          onCreated={() => {
            setAddModalOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
