"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Download,
  ExternalLink,
  Layers,
  MapPin as MapPinIcon,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import {
  MAP_LAYER_META,
  PRICE_TIER_META,
  type MapLayerKeyValue,
  type PinPriceTierValue,
} from "@/lib/kml-parser";
import { cn } from "@/lib/utils";

const GOOGLE_MY_MAPS_EMBED_URL =
  "https://www.google.com/maps/d/u/0/embed?mid=10kQBTO8p5BMNVDwD-sgrP4FvNDDCJWE&ehbc=2E312F";
const GOOGLE_MY_MAPS_VIEWER_URL =
  "https://www.google.com/maps/d/u/0/viewer?mid=10kQBTO8p5BMNVDwD-sgrP4FvNDDCJWE";

export interface MapPinRecord {
  id: string;
  slug: string;
  orderIndex: number;
  layer: MapLayerKeyValue;
  name: string;
  description: string;
  lat: number;
  lng: number;
  countryCode: string | null;
  priceTier: PinPriceTierValue;
  priceLabel: string | null;
  estimatedEur: number | null;
  isOffRoute: boolean;
  isOptional: boolean;
  status: "PLANNED" | "WISHLIST" | "VISITED" | "SKIPPED";
  notes: string | null;
  isUserCreated: boolean;
}

export interface MapRouteLegRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  mode: "FLIGHT" | "BOAT" | "TRAIN" | "BUS" | "MOTO";
  colorHex: string;
  width: number;
  coordinates: Array<[number, number]>;
}

interface MapDataProp {
  activeTrip: { id: string; title: string; slug: string };
  pins: MapPinRecord[];
  routeLegs: MapRouteLegRecord[];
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

const PIN_LAYERS: MapLayerKeyValue[] = [
  "MAIN_STOPS",
  "DEPARTURE_HUBS",
  "TEMPLES_CULTURE",
  "CAVES_NATURE",
  "OFF_ROUTE_DETOURS",
  "EXTRA_SLEEPS",
  "EXTRA_FEARS",
  "EXTRA_OCEAN",
  "EXTRA_CULTURE",
];

/**
 * Embedded Google My Maps view paired with the database-backed Synced Pin Tracker,
 * status/notes side drawer, `.kml` download, `+ Add Pin` modal, and `?pin=<slug>` deep-links.
 */
export function MapClient({ initialData }: { initialData: MapDataProp }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pins, setPins] = useState<MapPinRecord[]>(initialData.pins);
  const [enabledLayers, setEnabledLayers] = useState<Set<MapLayerKeyValue>>(
    () => new Set(PIN_LAYERS),
  );
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [priceFilter, setPriceFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [offRouteOnly, setOffRouteOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPin, setSelectedPin] = useState<MapPinRecord | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingPin, setSavingPin] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newPinForm, setNewPinForm] = useState({
    name: "",
    layer: "OFF_ROUTE_DETOURS" as MapLayerKeyValue,
    countryCode: "VN",
    lat: "",
    lng: "",
    priceTier: "NONE" as PinPriceTierValue,
    priceLabel: "",
    description: "",
  });

  // Handle `?pin=<slug>` deep-link
  useEffect(() => {
    const slug = searchParams.get("pin");
    if (!slug) return;
    const match = pins.find((p) => p.slug === slug);
    if (match) {
      setSelectedPin(match);
      setNoteDraft(match.notes ?? "");
      setEnabledLayers((prev) => {
        const next = new Set(prev);
        next.add(match.layer);
        return next;
      });
    }
  }, [searchParams, pins]);

  const filteredPins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pins.filter((p) => {
      if (!enabledLayers.has(p.layer)) return false;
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
  }, [pins, enabledLayers, countryFilter, priceFilter, statusFilter, offRouteOnly, searchQuery]);

  function toggleLayer(layer: MapLayerKeyValue): void {
    setEnabledLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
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
      const res = await fetch(withBasePath(`/api/map/pins/${selectedPin.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const json = (await res.json()) as { pin: MapPinRecord };
        setPins((prev) => prev.map((p) => (p.id === json.pin.id ? json.pin : p)));
        setSelectedPin(json.pin);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to update map pin:", error);
    } finally {
      setSavingPin(false);
    }
  }

  async function deleteSelectedPin(): Promise<void> {
    if (!selectedPin) return;
    setSavingPin(true);
    try {
      const res = await fetch(withBasePath(`/api/map/pins/${selectedPin.id}`), {
        method: "DELETE",
      });
      if (res.ok) {
        setPins((prev) => prev.filter((p) => p.id !== selectedPin.id));
        setSelectedPin(null);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to delete map pin:", error);
    } finally {
      setSavingPin(false);
    }
  }

  async function handleAddPin(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const lat = Number.parseFloat(newPinForm.lat);
    const lng = Number.parseFloat(newPinForm.lng);
    if (!newPinForm.name.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return;

    setSavingPin(true);
    try {
      const res = await fetch(withBasePath("/api/map/pins"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPinForm.name.trim(),
          layer: newPinForm.layer,
          countryCode: newPinForm.countryCode.trim() || null,
          lat,
          lng,
          priceTier: newPinForm.priceTier,
          priceLabel: newPinForm.priceLabel.trim() || null,
          description: newPinForm.description.trim(),
          isOffRoute: newPinForm.layer === "OFF_ROUTE_DETOURS",
          status: "WISHLIST",
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { pin: MapPinRecord };
        setPins((prev) => [...prev, json.pin]);
        setSelectedPin(json.pin);
        setNoteDraft(json.pin.notes ?? "");
        setAddModalOpen(false);
        setNewPinForm({
          name: "",
          layer: "OFF_ROUTE_DETOURS",
          countryCode: "VN",
          lat: "",
          lng: "",
          priceTier: "NONE",
          priceLabel: "",
          description: "",
        });
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to add map pin:", error);
    } finally {
      setSavingPin(false);
    }
  }

  const visitedCount = pins.filter((p) => p.status === "VISITED").length;
  const wishlistCount = pins.filter((p) => p.status === "WISHLIST").length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Route Map & Synced Pin Tracker"
        subtitle={`${pins.length} pins · ${initialData.routeLegs.length} transport lines · ${initialData.summary.detourCount} off-route detours · ${initialData.summary.extraCount} extraordinary extras`}
        actions={
          <>
            <a
              href={GOOGLE_MY_MAPS_VIEWER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Google Maps
            </a>
            <a
              href={withBasePath("/maps/SEA-2027-Solo-Complete-All-In-One.kml")}
              download="SEA-2027-Solo-Complete-All-In-One.kml"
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

      {/* Primary Google My Maps Embed + Optional Pin Detail Drawer */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={cn(selectedPin ? "lg:col-span-8" : "lg:col-span-12")}>
          <iframe
            src={GOOGLE_MY_MAPS_EMBED_URL}
            title="Southeast Asia 2027 Solo Route Map"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            className="h-[52vh] min-h-[340px] w-full rounded-2xl border border-stone-300 bg-stone-100 sm:h-[580px] lg:h-[680px]"
          />
        </div>

        {selectedPin ? (
          <Card className="flex flex-col justify-between p-4 lg:col-span-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700">
                    {MAP_LAYER_META[selectedPin.layer].emoji}{" "}
                    {MAP_LAYER_META[selectedPin.layer].shortLabel}
                  </span>
                  {selectedPin.countryCode ? (
                    <CountryBadge countryCode={selectedPin.countryCode} />
                  ) : null}
                  {selectedPin.isOffRoute ? (
                    <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-800">
                      Off-Route
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPin(null)}
                  className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Close pin details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <h2 className="font-serif text-lg font-medium text-stone-900">
                  {selectedPin.name}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-stone-400">
                  {selectedPin.lat.toFixed(4)}, {selectedPin.lng.toFixed(4)}
                </p>
              </div>

              {selectedPin.priceLabel ? (
                <div className="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                  {selectedPin.priceLabel}
                </div>
              ) : null}

              {selectedPin.description ? (
                <p className="whitespace-pre-line rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-sm leading-relaxed text-stone-800">
                  {selectedPin.description}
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
                      disabled={savingPin}
                      onClick={() => updateSelectedPin({ status: st })}
                      className={cn(
                        "rounded-lg border py-1.5 text-xs font-medium transition-colors",
                        selectedPin.status === st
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
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Driver tips, opening hours, ticket notes..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm outline-none focus:border-stone-400 focus:bg-white"
                />
                <button
                  type="button"
                  disabled={savingPin}
                  onClick={() => updateSelectedPin({ notes: noteDraft })}
                  className="mt-2 w-full rounded-xl bg-stone-900 py-2 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  Save Notes
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selectedPin.lat},${selectedPin.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Google Maps
              </a>
              {selectedPin.isUserCreated ? (
                <button
                  type="button"
                  disabled={savingPin}
                  onClick={deleteSelectedPin}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : null}
            </div>
          </Card>
        ) : null}
      </div>

      {/* Synced Pin Tracker */}
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
            <Layers className="h-3.5 w-3.5" />
            Synced Pin Tracker ({filteredPins.length} of {pins.length})
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="text-emerald-700">{visitedCount} visited</span>
            <span className="text-stone-300">·</span>
            <span className="text-violet-700">{wishlistCount} wishlist</span>
            <button
              type="button"
              onClick={() => setEnabledLayers(new Set(PIN_LAYERS))}
              className="rounded-md border border-stone-200 px-2 py-0.5 text-stone-600 hover:bg-stone-50"
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setEnabledLayers(new Set(["MAIN_STOPS"]))}
              className="rounded-md border border-stone-200 px-2 py-0.5 text-stone-600 hover:bg-stone-50"
            >
              Spine Only
            </button>
            <button
              type="button"
              onClick={() =>
                setEnabledLayers(
                  new Set(["EXTRA_SLEEPS", "EXTRA_FEARS", "EXTRA_OCEAN", "EXTRA_CULTURE"]),
                )
              }
              className="rounded-md border border-stone-200 px-2 py-0.5 text-stone-600 hover:bg-stone-50"
            >
              Extras Only
            </button>
          </div>
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
          {PIN_LAYERS.map((layer) => {
            const meta = MAP_LAYER_META[layer];
            const active = enabledLayers.has(layer);
            const count = pins.filter((p) => p.layer === layer).length;
            return (
              <button
                key={layer}
                type="button"
                onClick={() => toggleLayer(layer)}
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
                <span className={cn("font-mono text-xs", active ? "text-stone-300" : "text-stone-400")}>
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
                "rounded-xl border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap",
                offRouteOnly
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
              )}
            >
              Off-route
            </button>
          </div>
        </div>

        <div className="max-h-96 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-white">
          {filteredPins.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-stone-600">
              No pins match your current filters.
            </div>
          ) : (
            filteredPins.map((pin) => {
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
                    <span
                      style={{ backgroundColor: meta.colorHex }}
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-950">
                        {meta.emoji} {pin.name}
                      </p>
                      <p className="truncate text-xs text-stone-600">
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
        </div>
      </Card>

      {/* Add Pin Modal */}
      {addModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
          onClick={() => setAddModalOpen(false)}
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
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-md p-1 text-stone-400 hover:bg-stone-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleAddPin} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="font-medium text-stone-700">Name *</label>
                  <input
                    required
                    type="text"
                    value={newPinForm.name}
                    onChange={(e) => setNewPinForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g., Secret Waterfall near Pai"
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-stone-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-medium text-stone-700">Layer</label>
                    <select
                      value={newPinForm.layer}
                      onChange={(e) =>
                        setNewPinForm((f) => ({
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
                      value={newPinForm.countryCode}
                      onChange={(e) =>
                        setNewPinForm((f) => ({ ...f, countryCode: e.target.value.toUpperCase() }))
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
                      value={newPinForm.lat}
                      onChange={(e) => setNewPinForm((f) => ({ ...f, lat: e.target.value }))}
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
                      value={newPinForm.lng}
                      onChange={(e) => setNewPinForm((f) => ({ ...f, lng: e.target.value }))}
                      placeholder="98.4404"
                      className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-medium text-stone-700">Price Tier</label>
                    <select
                      value={newPinForm.priceTier}
                      onChange={(e) =>
                        setNewPinForm((f) => ({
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
                      value={newPinForm.priceLabel}
                      onChange={(e) => setNewPinForm((f) => ({ ...f, priceLabel: e.target.value }))}
                      placeholder="~€15"
                      className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-medium text-stone-700">Description / Tips</label>
                  <textarea
                    rows={2}
                    value={newPinForm.description}
                    onChange={(e) => setNewPinForm((f) => ({ ...f, description: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="rounded-xl border border-stone-200 px-3 py-2 font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPin}
                    className="rounded-xl bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    Save Pin
                  </button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
