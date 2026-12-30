"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, ExternalLink, Layers, Plus, Search } from "lucide-react";
import { PinDetailDrawer } from "@/components/map/PinDetailDrawer";
import { RouteMapEmbed } from "@/components/map/RouteMapEmbed";
import { SpotThumbnail } from "@/components/map/SpotThumbnail";
import { PIN_LAYERS, type MapPinRecord } from "@/components/map/types";
import { Card, PageHeader } from "@/components/ui/Primitives";
import { apiRequest } from "@/lib/api-client";
import { withBasePath } from "@/lib/base-path";
import {
  MAP_LAYER_META,
  PRICE_TIER_META,
  type MapLayerKeyValue,
  type PinPriceTierValue,
} from "@/lib/kml-parser";
import { DEFAULT_MY_MAPS_MID, buildMyMapsViewerUrl } from "@/lib/map-links";
import { cn } from "@/lib/utils";

const AddPinModal = dynamic(
  () => import("@/components/map/AddPinModal").then((mod) => mod.AddPinModal),
  { ssr: false },
);

const PIN_PAGE_SIZE = 50;

interface MapDataProp {
  activeTrip: { id: string; title: string; slug: string };
  pins: MapPinRecord[];
  routeLegCount?: number;
  summary: {
    totalPins: number;
    totalRouteLegs: number;
    detourCount: number;
    extraCount: number;
    visitedCount: number;
    wishlistCount: number;
    countries: string[];
    layerCounts: Record<string, number>;
  };
}

type CategoryFilter = "ALL" | "EXTRAS" | MapLayerKeyValue;

const EXTRA_LAYERS = new Set<MapLayerKeyValue>([
  "EXTRA_SLEEPS",
  "EXTRA_FEARS",
  "EXTRA_OCEAN",
  "EXTRA_CULTURE",
]);

/**
 * Full-width Google My Maps embed paired with a standalone, single-select Trip Spots Directory
 * (decoupled from the map), inline detail drawer, `.kml` download, lazy `+ Add Pin` modal, and `?pin=<slug>` deep-links.
 */
export function MapClient({ initialData }: { initialData: MapDataProp }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pins, setPins] = useState<MapPinRecord[]>(initialData.pins);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [priceFilter, setPriceFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [offRouteOnly, setOffRouteOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPin, setSelectedPin] = useState<MapPinRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PIN_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PIN_PAGE_SIZE);
  }, [categoryFilter, countryFilter, priceFilter, statusFilter, offRouteOnly, searchQuery]);

  useEffect(() => {
    const slug = searchParams.get("pin");
    if (!slug) return;
    const match = pins.find((p) => p.slug === slug);
    if (match) {
      setSelectedPin(match);
      setNoteDraft(match.notes ?? "");
      setCategoryFilter(match.layer);
    }
  }, [searchParams, pins]);

  const layerCounts = useMemo(() => {
    const counts = new Map<MapLayerKeyValue, number>();
    for (const p of pins) {
      counts.set(p.layer, (counts.get(p.layer) ?? 0) + 1);
    }
    return counts;
  }, [pins]);

  const { visitedCount, wishlistCount, extrasCount } = useMemo(() => {
    let visited = 0;
    let wishlist = 0;
    let extras = 0;
    for (const p of pins) {
      if (p.status === "VISITED") visited += 1;
      else if (p.status === "WISHLIST") wishlist += 1;
      if (EXTRA_LAYERS.has(p.layer)) extras += 1;
    }
    return { visitedCount: visited, wishlistCount: wishlist, extrasCount: extras };
  }, [pins]);

  const filteredPins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pins.filter((p) => {
      if (categoryFilter === "EXTRAS") {
        if (!EXTRA_LAYERS.has(p.layer)) return false;
      } else if (categoryFilter !== "ALL" && p.layer !== categoryFilter) {
        return false;
      }
      if (countryFilter !== "ALL" && p.countryCode !== countryFilter) return false;
      if (priceFilter !== "ALL" && p.priceTier !== priceFilter) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (offRouteOnly && !p.isOffRoute && p.layer !== "OFF_ROUTE_DETOURS") return false;
      if (
        q &&
        !`${p.name} ${p.description} ${p.countryCode ?? ""} ${p.priceLabel ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pins, categoryFilter, countryFilter, priceFilter, statusFilter, offRouteOnly, searchQuery]);

  function selectCategory(next: CategoryFilter): void {
    setCategoryFilter((prev) => (prev === next ? "ALL" : next));
  }

  function selectPin(pin: MapPinRecord): void {
    setSelectedPin(pin);
    setNoteDraft(pin.notes ?? "");
  }

  async function updateSelectedPin(patch: {
    status?: MapPinRecord["status"];
    notes?: string;
  }): Promise<void> {
    if (!selectedPin) return;
    setSavingPin(true);
    try {
      const result = await apiRequest<{ pin: MapPinRecord }>(`/api/map/pins/${selectedPin.id}`, {
        method: "PATCH",
        body: patch,
      });
      if (result.ok) {
        setPins((prev) => prev.map((p) => (p.id === result.data.pin.id ? result.data.pin : p)));
        setSelectedPin(result.data.pin);
        router.refresh();
      }
    } finally {
      setSavingPin(false);
    }
  }

  async function deleteSelectedPin(): Promise<void> {
    if (!selectedPin) return;
    setSavingPin(true);
    try {
      const result = await apiRequest(`/api/map/pins/${selectedPin.id}`, {
        method: "DELETE",
      });
      if (result.ok) {
        setPins((prev) => prev.filter((p) => p.id !== selectedPin.id));
        setSelectedPin(null);
        router.refresh();
      }
    } finally {
      setSavingPin(false);
    }
  }

  const totalRouteLegs = initialData.routeLegCount ?? initialData.summary.totalRouteLegs;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Route Map & Spots Directory"
        subtitle={`${pins.length} spots · ${totalRouteLegs} transport lines · ${initialData.summary.detourCount} off-route detours · ${initialData.summary.extraCount} extraordinary extras`}
        actions={
          <>
            <a
              href={buildMyMapsViewerUrl(DEFAULT_MY_MAPS_MID)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Google Maps
            </a>
            <a
              href={withBasePath("/maps/SEA-2027-Solo-100N-Final-Adjusted.kml")}
              download="SEA-2027-Solo-100N-Final-Adjusted.kml"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download .KML
            </a>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Pin
            </button>
          </>
        }
      />

      {/* Always full-width mobile-safe RouteMapEmbed (My Maps + Street Spot Map + custom link) */}
      <RouteMapEmbed
        focus={
          selectedPin
            ? {
                title: selectedPin.name,
                lat: selectedPin.lat,
                lng: selectedPin.lng,
              }
            : null
        }
        defaultMode="route"
        heightClass="h-[46vh] min-h-[320px] sm:h-[540px] lg:h-[620px]"
      />

      {/* Standalone Single-Select Trip Spots Directory */}
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
            <Layers className="h-3.5 w-3.5" />
            Trip Spots Directory ({filteredPins.length} of {pins.length})
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="text-emerald-700">{visitedCount} visited</span>
            <span className="text-stone-300">·</span>
            <span className="text-violet-700">{wishlistCount} wishlist</span>
          </div>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={cn(
              "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
              categoryFilter === "ALL"
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
            )}
          >
            <span>All</span>
            <span
              className={cn(
                "font-mono text-xs",
                categoryFilter === "ALL" ? "text-stone-300" : "text-stone-400",
              )}
            >
              {pins.length}
            </span>
          </button>
          {extrasCount > 0 ? (
            <button
              type="button"
              onClick={() => selectCategory("EXTRAS")}
              className={cn(
                "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                categoryFilter === "EXTRAS"
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
              )}
            >
              <span>All Extras</span>
              <span
                className={cn(
                  "font-mono text-xs",
                  categoryFilter === "EXTRAS" ? "text-stone-300" : "text-stone-400",
                )}
              >
                {extrasCount}
              </span>
            </button>
          ) : null}
          {PIN_LAYERS.filter((layer) => (layerCounts.get(layer) ?? 0) > 0).map((layer) => {
            const meta = MAP_LAYER_META[layer];
            const active = categoryFilter === layer;
            const count = layerCounts.get(layer) ?? 0;
            return (
              <button
                key={layer}
                type="button"
                onClick={() => selectCategory(layer)}
                className={cn(
                  "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
                )}
              >
                <span
                  style={{ backgroundColor: active ? meta.colorHex : "#a8a29e" }}
                  className="h-2 w-2 rounded-full"
                />
                <span>{meta.emoji}</span>
                <span>{meta.shortLabel}</span>
                <span
                  className={cn("font-mono text-xs", active ? "text-stone-300" : "text-stone-400")}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search caves, temples, detours, guitar..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-stone-400 focus:bg-white"
            />
          </div>
          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Countries</option>
            {initialData.summary.countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by price tier"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Price Tiers</option>
            {(Object.keys(PRICE_TIER_META) as PinPriceTierValue[]).map((tier) => (
              <option key={tier} value={tier}>
                {PRICE_TIER_META[tier].label}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 rounded-xl border border-stone-200 bg-white px-2 py-1.5 text-xs"
            >
              <option value="ALL">All Status</option>
              <option value="PLANNED">Planned</option>
              <option value="WISHLIST">Wishlist</option>
              <option value="VISITED">Visited</option>
              <option value="SKIPPED">Skipped</option>
            </select>
            <button
              type="button"
              onClick={() => setOffRouteOnly((v) => !v)}
              className={cn(
                "whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-medium",
                offRouteOnly
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
              )}
            >
              Off-route
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            className={cn(
              "max-h-[460px] divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-white",
              selectedPin ? "lg:col-span-7" : "lg:col-span-12",
            )}
          >
            {filteredPins.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-stone-600">
                No spots match your current filters.
              </div>
            ) : (
              filteredPins.slice(0, visibleCount).map((pin) => {
                const meta = MAP_LAYER_META[pin.layer];
                const isSelected = selectedPin?.id === pin.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => selectPin(pin)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-stone-50",
                      isSelected && "bg-amber-50/70",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <SpotThumbnail
                        src={pin.imageUrl}
                        alt={pin.name}
                        fallbackEmoji={meta.emoji}
                        variant="thumb"
                        className="h-11 w-11"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-stone-950">{pin.name}</p>
                        <p className="truncate text-xs text-stone-600">
                          <span
                            style={{ backgroundColor: meta.colorHex }}
                            className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                          />
                          {meta.shortLabel}
                          {pin.countryCode ? ` · ${pin.countryCode}` : ""}
                          {pin.priceLabel ? ` · ${pin.priceLabel}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {pin.isOffRoute ? (
                        <span className="rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-xs font-medium text-violet-800">
                          Off-Route
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 font-mono text-xs font-medium",
                          pin.status === "VISITED"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : pin.status === "WISHLIST"
                              ? "border-violet-200 bg-violet-50 text-violet-700"
                              : pin.status === "SKIPPED"
                                ? "border-stone-200 bg-stone-100 text-stone-600"
                                : "border-stone-200 bg-white text-stone-600",
                        )}
                      >
                        {pin.status}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
            {filteredPins.length > visibleCount ? (
              <div className="flex flex-wrap items-center justify-center gap-2 bg-stone-50 px-4 py-3 text-xs">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PIN_PAGE_SIZE)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-900 hover:bg-stone-100"
                >
                  Show {Math.min(PIN_PAGE_SIZE, filteredPins.length - visibleCount)} more (
                  {filteredPins.length - visibleCount} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredPins.length)}
                  className="rounded-lg px-2.5 py-1.5 font-medium text-stone-600 hover:text-stone-950"
                >
                  Show all {filteredPins.length}
                </button>
              </div>
            ) : null}
          </div>

          {selectedPin ? (
            <PinDetailDrawer
              pin={selectedPin}
              noteDraft={noteDraft}
              saving={savingPin}
              onNoteDraftChange={setNoteDraft}
              onClose={() => setSelectedPin(null)}
              onUpdateStatus={(status) => updateSelectedPin({ status })}
              onSaveNotes={() => updateSelectedPin({ notes: noteDraft })}
              onDelete={deleteSelectedPin}
            />
          ) : null}
        </div>
      </Card>

      {addModalOpen ? (
        <AddPinModal
          onClose={() => setAddModalOpen(false)}
          onCreated={(pin) => {
            setPins((prev) => [...prev, pin]);
            setSelectedPin(pin);
            setNoteDraft(pin.notes ?? "");
            setAddModalOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
