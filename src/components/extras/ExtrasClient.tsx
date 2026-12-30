"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, Compass, Map as MapIcon, Plus, Sparkles, Trash2 } from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import {
  MAP_LAYER_META,
  PRICE_TIER_META,
  type MapLayerKeyValue,
  type PinPriceTierValue,
} from "@/lib/kml-parser";
import { formatEur } from "@/lib/fx";
import { cn } from "@/lib/utils";

interface PinRow {
  id: string;
  slug: string;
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
}

interface FlexDayRow {
  id: string;
  slug: string;
  title: string;
  countryCode: string;
  extraNights: number;
  estimatedEur: number;
  windowNote: string;
  whyWorthIt: string;
  isSelected: boolean;
  mapPinSlug: string | null;
  notes: string | null;
  isUserCreated: boolean;
}

interface ExtrasDataProp {
  activeTrip: { id: string; title: string };
  activePlan: { slug: string; name: string; totalNights: number } | null;
  extraPins: PinRow[];
  detourPins: PinRow[];
  flexDays: FlexDayRow[];
  summary: {
    extraCount: number;
    detourCount: number;
    sleepsCount: number;
    fearsCount: number;
    oceanCount: number;
    cultureCount: number;
    flexCount: number;
    selectedFlexNights: number;
    selectedFlexEur: number;
  };
}

/**
 * Extras, Off-Route Detours & Extra Flex Days Planner with 3 interactive tabs.
 */
export function ExtrasClient({ data }: { data: ExtrasDataProp }) {
  const router = useRouter();
  const [tab, setTab] = useState<"extras" | "detours" | "flex">("extras");
  const [extraLayerFilter, setExtraLayerFilter] = useState<string>("ALL");
  const [detourCountryFilter, setDetourCountryFilter] = useState<string>("ALL");
  const [extraPins, setExtraPins] = useState(data.extraPins);
  const [detourPins, setDetourPins] = useState(data.detourPins);
  const [flexDays, setFlexDays] = useState(data.flexDays);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showAddFlex, setShowAddFlex] = useState(false);
  const [expandedPinIds, setExpandedPinIds] = useState<Set<string>>(() => new Set());
  const [flexForm, setFlexForm] = useState({
    title: "",
    countryCode: "VN",
    extraNights: "2",
    estimatedEur: "80",
    windowNote: "Flexible",
    whyWorthIt: "",
  });

  const baseNights = data.activePlan?.totalNights ?? 100;
  const selectedFlexNights = flexDays
    .filter((f) => f.isSelected)
    .reduce((acc, f) => acc + f.extraNights, 0);
  const selectedFlexEur = flexDays
    .filter((f) => f.isSelected)
    .reduce((acc, f) => acc + f.estimatedEur, 0);

  const visibleExtras = extraPins.filter(
    (p) => extraLayerFilter === "ALL" || p.layer === extraLayerFilter,
  );
  const detourCountries = Array.from(
    new Set(detourPins.map((p) => p.countryCode).filter((c): c is string => Boolean(c))),
  ).sort();
  const visibleDetours = detourPins.filter(
    (p) => detourCountryFilter === "ALL" || p.countryCode === detourCountryFilter,
  );

  async function cyclePinStatus(pin: PinRow, isDetour: boolean): Promise<void> {
    const nextStatus: PinRow["status"] =
      pin.status === "PLANNED"
        ? "WISHLIST"
        : pin.status === "WISHLIST"
          ? "VISITED"
          : pin.status === "VISITED"
            ? "SKIPPED"
            : "PLANNED";
    setBusyId(pin.id);
    try {
      const res = await fetch(withBasePath(`/api/map/pins/${pin.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const updater = (prev: PinRow[]) =>
          prev.map((p) => (p.id === pin.id ? { ...p, status: nextStatus } : p));
        if (isDetour) setDetourPins(updater);
        else setExtraPins(updater);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to cycle pin status:", error);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFlexDay(item: FlexDayRow): Promise<void> {
    setBusyId(item.id);
    try {
      const res = await fetch(withBasePath(`/api/flex-days/${item.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSelected: !item.isSelected }),
      });
      if (res.ok) {
        setFlexDays((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, isSelected: !f.isSelected } : f)),
        );
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to toggle flex day:", error);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddFlex(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!flexForm.title.trim() || !flexForm.whyWorthIt.trim()) return;
    setBusyId("add-flex");
    try {
      const res = await fetch(withBasePath("/api/flex-days"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: flexForm.title.trim(),
          countryCode: flexForm.countryCode.trim().toUpperCase(),
          extraNights: Number.parseInt(flexForm.extraNights, 10) || 1,
          estimatedEur: Number.parseFloat(flexForm.estimatedEur) || 0,
          windowNote: flexForm.windowNote.trim() || "Flexible",
          whyWorthIt: flexForm.whyWorthIt.trim(),
          isSelected: true,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { flexDay: FlexDayRow };
        setFlexDays((prev) => [...prev, json.flexDay]);
        setFlexForm({
          title: "",
          countryCode: "VN",
          extraNights: "2",
          estimatedEur: "80",
          windowNote: "Flexible",
          whyWorthIt: "",
        });
        setShowAddFlex(false);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to add flex day:", error);
    } finally {
      setBusyId(null);
    }
  }

  async function deleteFlex(id: string): Promise<void> {
    setBusyId(id);
    try {
      const res = await fetch(withBasePath(`/api/flex-days/${id}`), { method: "DELETE" });
      if (res.ok) {
        setFlexDays((prev) => prev.filter((f) => f.id !== id));
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to delete flex day:", error);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Extras, Detours & Extra Flex Days"
        subtitle={`Priced extraordinary experiences, ${detourPins.length} slightly off-route KML detours, and toggleable bonus days when you want to slow down.`}
        actions={
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
          >
            <MapIcon className="h-3.5 w-3.5" />
            Open Full Map
          </Link>
        }
      />

      {/* Tabs */}
      <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto border-b border-stone-300 pb-3 sm:flex-wrap">
        <button
          type="button"
          onClick={() => setTab("extras")}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
            tab === "extras"
              ? "bg-stone-900 text-white"
              : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
          )}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Extraordinary Experiences ({extraPins.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("detours")}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
            tab === "detours"
              ? "bg-stone-900 text-white"
              : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
          )}
        >
          <Compass className="h-3.5 w-3.5" />
          Off-Route Detours ({detourPins.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("flex")}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
            tab === "flex"
              ? "bg-stone-900 text-white"
              : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
          )}
        >
          <CalendarPlus className="h-3.5 w-3.5" />
          Extra Flex Days ({flexDays.length})
        </button>
      </div>

      {/* Tab 1: Priced Extraordinary Experiences */}
      {tab === "extras" ? (
        <div className="space-y-4">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {(
              [
                ["ALL", `All (${extraPins.length})`],
                ["EXTRA_SLEEPS", `⛺ Sleeps (${data.summary.sleepsCount})`],
                ["EXTRA_FEARS", `🪂 Fear Ladder (${data.summary.fearsCount})`],
                ["EXTRA_OCEAN", `🦈 Ocean (${data.summary.oceanCount})`],
                ["EXTRA_CULTURE", `🎸 Retreats & Guitar (${data.summary.cultureCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setExtraLayerFilter(key)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold",
                  extraLayerFilter === key
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
                )}
              >
                {label}
              </button>
            ))}
          </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {visibleExtras.map((pin) => {
              const meta = MAP_LAYER_META[pin.layer];
              const priceMeta = PRICE_TIER_META[pin.priceTier];
              const isPinOpen = expandedPinIds.has(pin.id);
              const isLongDesc = (pin.description?.length ?? 0) > 130;
              return (
                <Card
                  key={pin.id}
                  style={{ borderLeftColor: meta.colorHex }}
                  className="flex flex-col justify-between border-l-4 p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-900">
                          {meta.emoji} {meta.shortLabel}
                        </span>
                        {pin.countryCode ? <CountryBadge countryCode={pin.countryCode} /> : null}
                      </div>
                      <span
                        className={cn(
                          "rounded-md border px-2.5 py-0.5 text-xs font-semibold",
                          priceMeta.badgeClass,
                        )}
                      >
                        {pin.priceLabel ?? priceMeta.shortLabel}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-serif text-lg font-semibold text-stone-950">
                      {pin.name}
                    </h3>
                    {pin.description ? (
                      <div className="mt-1.5">
                        <p
                          className={cn(
                            "text-sm leading-relaxed text-stone-700",
                            !isPinOpen && "line-clamp-2",
                          )}
                        >
                          {pin.description}
                        </p>
                        {isLongDesc ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPinIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(pin.id)) next.delete(pin.id);
                                else next.add(pin.id);
                                return next;
                              })
                            }
                            className="mt-1 text-xs font-semibold text-stone-900 hover:underline"
                          >
                            {isPinOpen ? "Show less" : "Read more"}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                    <button
                      type="button"
                      disabled={busyId === pin.id}
                      onClick={() => cyclePinStatus(pin, false)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs font-medium",
                        pin.status === "VISITED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : pin.status === "WISHLIST"
                            ? "border-violet-200 bg-violet-50 text-violet-800"
                            : pin.status === "SKIPPED"
                              ? "border-stone-200 bg-stone-100 text-stone-600"
                              : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
                      )}
                    >
                      Status: {pin.status}
                    </button>
                    <Link
                      href={`/map?pin=${pin.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:text-stone-950"
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      Show on map
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Tab 2: 59 Off-Route Detours */}
      {tab === "detours" ? (
        <div className="space-y-4">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            <button
              type="button"
              onClick={() => setDetourCountryFilter("ALL")}
              className={cn(
                "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold",
                detourCountryFilter === "ALL"
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
              )}
            >
              All ({detourPins.length})
            </button>
            {detourCountries.map((cc) => (
              <button
                key={cc}
                type="button"
                onClick={() => setDetourCountryFilter(cc)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold",
                  detourCountryFilter === cc
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
                )}
              >
                {cc} ({detourPins.filter((p) => p.countryCode === cc).length})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleDetours.map((pin) => (
              <Card
                key={pin.id}
                className="flex flex-col justify-between border-l-4 border-l-violet-700 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    {pin.countryCode ? <CountryBadge countryCode={pin.countryCode} /> : <span />}
                    <span className="rounded-md bg-violet-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                      Off-Route
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-serif text-base font-semibold text-stone-950">
                    {pin.name}
                  </h3>
                  {pin.description ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-700">
                      {pin.description}
                    </p>
                  ) : null}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2">
                  <button
                    type="button"
                    disabled={busyId === pin.id}
                    onClick={() => cyclePinStatus(pin, true)}
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-xs font-medium",
                      pin.status === "WISHLIST"
                        ? "border-violet-200 bg-violet-50 text-violet-800"
                        : pin.status === "VISITED"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-stone-200 bg-white text-stone-600",
                    )}
                  >
                    {pin.status}
                  </button>
                  <Link
                    href={`/map?pin=${pin.slug}`}
                    className="text-xs font-medium text-stone-700 hover:underline"
                  >
                    View on map →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* Tab 3: Extra Flex Days Planner */}
      {tab === "flex" ? (
        <div className="space-y-4">
          <Card className="flex flex-wrap items-center justify-between gap-4 border-emerald-200 bg-emerald-50/60 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Live Flex-Day Simulator
              </p>
              <p className="mt-0.5 text-sm text-stone-800">
                Base plan: <strong className="font-mono">{baseNights}n</strong> + Selected extra days:{" "}
                <strong className="font-mono text-emerald-800">+{selectedFlexNights}n</strong> ={" "}
                <strong className="font-mono">{baseNights + selectedFlexNights}n</strong> total (
                <span className="font-mono">+{formatEur(selectedFlexEur)}</span>)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddFlex((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Extra Day Idea
            </button>
          </Card>

          {showAddFlex ? (
            <Card className="p-4">
              <form onSubmit={handleAddFlex} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-4">
                <input
                  required
                  placeholder="Title (e.g., Sapa rice terraces)"
                  value={flexForm.title}
                  onChange={(e) => setFlexForm((f) => ({ ...f, title: e.target.value }))}
                  className="rounded-xl border border-stone-200 px-3 py-2 sm:col-span-2"
                />
                <input
                  required
                  placeholder="Country (VN)"
                  maxLength={4}
                  value={flexForm.countryCode}
                  onChange={(e) =>
                    setFlexForm((f) => ({ ...f, countryCode: e.target.value.toUpperCase() }))
                  }
                  className="rounded-xl border border-stone-200 px-3 py-2 uppercase"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="number"
                    min={1}
                    max={30}
                    placeholder="Nights"
                    value={flexForm.extraNights}
                    onChange={(e) => setFlexForm((f) => ({ ...f, extraNights: e.target.value }))}
                    className="rounded-xl border border-stone-200 px-2 py-2 font-mono"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="EUR"
                    value={flexForm.estimatedEur}
                    onChange={(e) => setFlexForm((f) => ({ ...f, estimatedEur: e.target.value }))}
                    className="rounded-xl border border-stone-200 px-2 py-2 font-mono"
                  />
                </div>
                <input
                  placeholder="Window / visa note"
                  value={flexForm.windowNote}
                  onChange={(e) => setFlexForm((f) => ({ ...f, windowNote: e.target.value }))}
                  className="rounded-xl border border-stone-200 px-3 py-2"
                />
                <input
                  required
                  placeholder="Why worth it?"
                  value={flexForm.whyWorthIt}
                  onChange={(e) => setFlexForm((f) => ({ ...f, whyWorthIt: e.target.value }))}
                  className="rounded-xl border border-stone-200 px-3 py-2 sm:col-span-2"
                />
                <button
                  type="submit"
                  disabled={busyId === "add-flex"}
                  className="rounded-xl bg-stone-900 px-3 py-2 font-medium text-white hover:bg-stone-800"
                >
                  Save Option
                </button>
              </form>
            </Card>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {flexDays.map((item) => (
              <Card
                key={item.id}
                className={cn(
                  "p-4 transition-colors",
                  item.isSelected && "border-emerald-300 bg-emerald-50/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CountryBadge countryCode={item.countryCode} />
                      <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-stone-800">
                        +{item.extraNights}n
                      </span>
                      <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-900">
                        ~{formatEur(item.estimatedEur)}
                      </span>
                    </div>
                    <h3 className="font-serif text-base font-medium text-stone-900">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => toggleFlexDay(item)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap",
                      item.isSelected
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
                    )}
                  >
                    {item.isSelected ? "Added ✓" : "+ Include"}
                  </button>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-stone-700">{item.whyWorthIt}</p>
                <div className="mt-3 flex items-center justify-between border-t border-stone-200/80 pt-2.5 text-xs text-stone-600">
                  <span>{item.windowNote}</span>
                  <div className="flex items-center gap-2">
                    {item.mapPinSlug ? (
                      <Link
                        href={`/map?pin=${item.mapPinSlug}`}
                        className="font-medium text-stone-700 hover:underline"
                      >
                        Map pin →
                      </Link>
                    ) : null}
                    {item.isUserCreated ? (
                      <button
                        type="button"
                        onClick={() => deleteFlex(item.id)}
                        className="text-rose-600 hover:text-rose-800"
                        aria-label="Delete flex option"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
