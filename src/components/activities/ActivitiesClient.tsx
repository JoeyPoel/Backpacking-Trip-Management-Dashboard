"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  LayoutGrid,
  List,
  Map as MapIcon,
  Navigation,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { SpotThumbnail } from "@/components/map/SpotThumbnail";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import {
  ACTIVITY_CATEGORY_META,
  getActivityMedia,
  type ActivityCategoryKey,
} from "@/lib/activity-media";
import { apiRequest } from "@/lib/api-client";
import { withBasePath } from "@/lib/base-path";
import { formatHumanDate } from "@/lib/destination-media";
import { formatEur } from "@/lib/fx";
import {
  MAP_LAYER_META,
  PRICE_TIER_META,
  type MapLayerKeyValue,
  type PinPriceTierValue,
} from "@/lib/kml-parser";
import { buildDirectionsUrl } from "@/lib/map-links";
import { cn } from "@/lib/utils";
import type { AllActivitiesData } from "@/server/services/activities";

type ScheduledRow = AllActivitiesData["scheduled"][number];
type SpotRow = AllActivitiesData["spots"][number];
type MainTab = "scheduled" | "spots";
type SpotLayerFilter = "ALL" | "NATURE" | "TEMPLES" | "EXTRAS" | "DETOURS";

const SPOTS_PAGE_SIZE = 48;

const CATEGORY_KEYS: readonly ActivityCategoryKey[] = [
  "SIGHT",
  "HIKE",
  "DIVE",
  "PARTY",
  "RECOVERY",
  "TRANSIT",
  "ADMIN",
];

/**
 * Unified, visual All Activities Hub (`/activities`) featuring scheduled itinerary activities
 * (checkable, grouped by stop or card grid) and a photo-backed Explore Spots & Extras gallery.
 */
export function ActivitiesClient({ initialData }: { initialData: AllActivitiesData }) {
  const router = useRouter();
  const [tab, setTab] = useState<MainTab>("scheduled");
  const [scheduled, setScheduled] = useState<ScheduledRow[]>(initialData.scheduled);
  const [spots, setSpots] = useState<SpotRow[]>(initialData.spots);

  // Scheduled filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ActivityCategoryKey>("ALL");
  const [hideTransit, setHideTransit] = useState(false);
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [doneFilter, setDoneFilter] = useState<"ALL" | "TODO" | "DONE">("ALL");
  const [layoutMode, setLayoutMode] = useState<"grouped" | "grid">("grouped");

  // Spot filters
  const [spotLayerFilter, setSpotLayerFilter] = useState<SpotLayerFilter>("ALL");
  const [spotStatusFilter, setSpotStatusFilter] = useState("ALL");
  const [spotVisibleCount, setSpotVisibleCount] = useState(SPOTS_PAGE_SIZE);

  // UI state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add Activity form
  const [newDayId, setNewDayId] = useState(initialData.dayOptions[0]?.id ?? "");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<ActivityCategoryKey>("SIGHT");
  const [newTimeSlot, setNewTimeSlot] = useState("");
  const [newEurCost, setNewEurCost] = useState("");
  const [newWarning, setNewWarning] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const countries = useMemo(
    () =>
      Array.from(
        new Set([
          ...scheduled.map((a) => a.countryCode),
          ...spots.map((s) => s.countryCode).filter((c): c is string => Boolean(c)),
        ]),
      ).sort(),
    [scheduled, spots],
  );

  const liveSummary = useMemo(() => {
    const scheduledDone = scheduled.filter((a) => a.isCompleted).length;
    const scheduledNonTransit = scheduled.filter(
      (a) => a.category !== "TRANSIT" && a.category !== "ADMIN",
    ).length;
    const pricedEurTotal =
      Math.round(scheduled.reduce((acc, a) => acc + (a.eurCost ?? 0), 0) * 100) / 100;
    const spotsVisited = spots.filter((s) => s.status === "VISITED").length;
    return {
      scheduledTotal: scheduled.length,
      scheduledDone,
      scheduledNonTransit,
      pricedEurTotal,
      spotsTotal: spots.length,
      spotsVisited,
    };
  }, [scheduled, spots]);

  const filteredScheduled = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scheduled.filter((a) => {
      if (hideTransit && (a.category === "TRANSIT" || a.category === "ADMIN")) return false;
      if (categoryFilter !== "ALL" && a.category !== categoryFilter) return false;
      if (countryFilter !== "ALL" && a.countryCode !== countryFilter) return false;
      if (doneFilter === "TODO" && a.isCompleted) return false;
      if (doneFilter === "DONE" && !a.isCompleted) return false;
      if (
        q &&
        !`${a.title} ${a.stopTitle} ${a.stopLocation} ${a.operationalWarning ?? ""} ${a.holidayClosureTag ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [scheduled, searchQuery, hideTransit, categoryFilter, countryFilter, doneFilter]);

  const groupedByStop = useMemo(() => {
    const groups: Array<{
      stopId: string;
      stopSlug: string;
      stopTitle: string;
      countryCode: string;
      firstDate: string;
      items: ScheduledRow[];
    }> = [];
    const indexByStop = new Map<string, number>();

    for (const row of filteredScheduled) {
      const existingIdx = indexByStop.get(row.stopId);
      if (existingIdx !== undefined) {
        groups[existingIdx]!.items.push(row);
      } else {
        indexByStop.set(row.stopId, groups.length);
        groups.push({
          stopId: row.stopId,
          stopSlug: row.stopSlug,
          stopTitle: row.stopTitle,
          countryCode: row.countryCode,
          firstDate: row.date,
          items: [row],
        });
      }
    }
    return groups;
  }, [filteredScheduled]);

  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spots.filter((s) => {
      if (spotLayerFilter === "NATURE" && s.layer !== "CAVES_NATURE") return false;
      if (spotLayerFilter === "TEMPLES" && s.layer !== "TEMPLES_CULTURE") return false;
      if (spotLayerFilter === "EXTRAS" && !s.layer.startsWith("EXTRA_")) return false;
      if (spotLayerFilter === "DETOURS" && s.layer !== "OFF_ROUTE_DETOURS") return false;
      if (countryFilter !== "ALL" && s.countryCode !== countryFilter) return false;
      if (spotStatusFilter !== "ALL" && s.status !== spotStatusFilter) return false;
      if (
        q &&
        !`${s.name} ${s.description} ${s.countryCode ?? ""} ${s.priceLabel ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [spots, searchQuery, spotLayerFilter, countryFilter, spotStatusFilter]);

  async function toggleActivityDone(row: ScheduledRow): Promise<void> {
    const nextVal = !row.isCompleted;
    setBusyId(row.id);
    setScheduled((prev) =>
      prev.map((a) => (a.id === row.id ? { ...a, isCompleted: nextVal } : a)),
    );
    const res = await apiRequest(`/api/activities/${row.id}`, {
      method: "PATCH",
      body: { isCompleted: nextVal },
    });
    setBusyId(null);
    if (!res.ok) {
      setScheduled((prev) =>
        prev.map((a) => (a.id === row.id ? { ...a, isCompleted: row.isCompleted } : a)),
      );
      setFeedback(res.error ?? "Failed to update activity.");
    }
  }

  async function deleteActivity(row: ScheduledRow): Promise<void> {
    setBusyId(row.id);
    const res = await apiRequest(`/api/activities/${row.id}`, { method: "DELETE" });
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.error ?? "Failed to delete activity.");
      return;
    }
    setScheduled((prev) => prev.filter((a) => a.id !== row.id));
    setFeedback(`Removed "${row.title}"`);
    router.refresh();
  }

  async function cycleSpotStatus(spot: SpotRow): Promise<void> {
    const nextStatus: SpotRow["status"] =
      spot.status === "PLANNED"
        ? "WISHLIST"
        : spot.status === "WISHLIST"
          ? "VISITED"
          : spot.status === "VISITED"
            ? "SKIPPED"
            : "PLANNED";
    setBusyId(spot.id);
    const res = await apiRequest<{ pin: SpotRow }>(`/api/map/pins/${spot.id}`, {
      method: "PATCH",
      body: { status: nextStatus },
    });
    setBusyId(null);
    if (res.ok && res.data?.pin) {
      setSpots((prev) => prev.map((s) => (s.id === spot.id ? { ...s, status: nextStatus } : s)));
    } else {
      setFeedback(res.error ?? "Failed to update spot status.");
    }
  }

  async function handleCreateActivity(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newDayId || !newTitle.trim()) return;
    setIsCreating(true);
    setFeedback(null);

    const parsedCost = newEurCost.trim() === "" ? undefined : Number.parseFloat(newEurCost);
    const res = await apiRequest<{
      activity: {
        id: string;
        timeSlot: string | null;
        title: string;
        category: ActivityCategoryKey;
        eurCost: number | null;
        operationalWarning: string | null;
        isCompleted: boolean;
      };
    }>("/api/activities", {
      method: "POST",
      body: {
        dayId: newDayId,
        title: newTitle.trim(),
        category: newCategory,
        timeSlot: newTimeSlot.trim() || undefined,
        eurCost: parsedCost !== undefined && Number.isFinite(parsedCost) ? parsedCost : undefined,
        operationalWarning: newWarning.trim() || undefined,
      },
    });

    setIsCreating(false);
    if (!res.ok || !res.data?.activity) {
      setFeedback(res.error ?? "Could not add activity.");
      return;
    }

    const dayMeta = initialData.dayOptions.find((d) => d.id === newDayId);
    const created = res.data.activity;
    setScheduled((prev) => [
      ...prev,
      {
        id: created.id,
        dayId: newDayId,
        dayNumber: dayMeta?.dayNumber ?? 1,
        date: dayMeta?.date ?? "",
        dayOfWeek: dayMeta?.dayOfWeek ?? "",
        countryCode: dayMeta?.countryCode ?? "TH",
        stopId: dayMeta?.stopTitle ?? newDayId,
        stopSlug: "",
        stopTitle: dayMeta?.stopTitle ?? "Custom",
        stopLocation: "",
        timeSlot: created.timeSlot,
        title: created.title,
        category: created.category,
        eurCost: created.eurCost,
        operationalWarning: created.operationalWarning,
        holidayClosureTag: null,
        bookingUrl: null,
        imageUrl: null,
        isCompleted: false,
        isUserCreated: true,
      },
    ]);
    setAddModalOpen(false);
    setNewTitle("");
    setNewTimeSlot("");
    setNewEurCost("");
    setNewWarning("");
    setFeedback(`Added "${created.title}"`);
    router.refresh();
  }

  function renderScheduledCard(row: ScheduledRow, compactRow: boolean) {
    const media = getActivityMedia({
      title: row.title,
      category: row.category,
      countryCode: row.countryCode,
      stopSlug: row.stopSlug,
      customImageUrl: row.imageUrl,
    });
    const isBusy = busyId === row.id;

    return (
      <div
        key={row.id}
        className={cn(
          compactRow
            ? "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-stone-50"
            : "overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm",
          row.isCompleted && "opacity-75",
        )}
      >
        {!compactRow ? (
          <div className="relative h-32 w-full bg-stone-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(media.image)}
              alt={media.alt}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span
              className={cn(
                "absolute left-2.5 top-2.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm",
                media.meta.badgeClass,
              )}
            >
              {media.meta.label}
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => toggleActivityDone(row)}
              aria-label={`Toggle ${row.title}`}
              className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-stone-800 shadow-sm"
            >
              {row.isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              ) : (
                <Circle className="h-5 w-5 text-stone-400" />
              )}
            </button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => toggleActivityDone(row)}
              aria-label={`Toggle ${row.title}`}
              className="mt-0.5 text-stone-400 hover:text-emerald-700"
            >
              {row.isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              ) : (
                <Circle className="h-5 w-5" />
              )}
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(media.image)}
              alt={media.alt}
              loading="lazy"
              className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 object-cover"
            />
          </div>
        )}

        <div className={cn("min-w-0 flex-1 space-y-1", !compactRow && "p-3.5")}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-stone-600">
              D{row.dayNumber} · {formatHumanDate(row.date)}
            </span>
            {row.timeSlot ? (
              <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-800">
                {row.timeSlot}
              </span>
            ) : null}
            {compactRow ? (
              <span
                className={cn(
                  "rounded-md border px-1.5 py-0.5 text-[11px] font-semibold",
                  media.meta.badgeClass,
                )}
              >
                {media.meta.label}
              </span>
            ) : null}
            {row.eurCost != null && row.eurCost > 0 ? (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                {formatEur(row.eurCost)}
              </span>
            ) : null}
          </div>

          <p
            className={cn(
              "text-sm font-semibold text-stone-950",
              row.isCompleted && "text-stone-500 line-through",
            )}
          >
            {row.title}
          </p>

          {!compactRow && row.stopSlug ? (
            <Link
              href={`/itinerary?stop=${row.stopSlug}`}
              className="block truncate text-xs font-medium text-sky-800 hover:underline"
            >
              {row.stopTitle}
            </Link>
          ) : null}

          {row.operationalWarning ? (
            <p className="inline-flex items-start gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-950">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-700" />
              <span>{row.operationalWarning}</span>
            </p>
          ) : null}

          {row.holidayClosureTag ? (
            <span className="inline-block rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900">
              {row.holidayClosureTag}
            </span>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            {row.bookingUrl ? (
              <a
                href={row.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:underline"
              >
                Booking link <ExternalLink className="h-3 w-3" />
              </a>
            ) : null}
            {row.isUserCreated ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => deleteActivity(row)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Trip Activities"
        subtitle={`${liveSummary.scheduledTotal} scheduled itinerary activities + ${liveSummary.spotsTotal} visual route spots & extraordinary experiences across ${initialData.activeTrip.title}.`}
        actions={
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Activity
          </button>
        }
      />

      {feedback ? (
        <div className="flex items-center justify-between rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-medium text-stone-900">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-stone-500 hover:text-stone-900"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-l-4 border-l-emerald-700 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Scheduled Done
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {liveSummary.scheduledDone} / {liveSummary.scheduledTotal}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-600">Day-by-day checklist</p>
        </Card>

        <Card className="border-l-4 border-l-orange-600 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Highlights
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {liveSummary.scheduledNonTransit}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-600">Excl. transit &amp; admin</p>
        </Card>

        <Card className="border-l-4 border-l-violet-700 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Spots &amp; Extras
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {liveSummary.spotsVisited} / {liveSummary.spotsTotal}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-600">
            {initialData.summary.extraTotal} extraordinary picks
          </p>
        </Card>

        <Card className="border-l-4 border-l-amber-600 p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Priced Items
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(liveSummary.pricedEurTotal)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-600">Listed activity costs</p>
        </Card>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-stone-300 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab("scheduled")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
              tab === "scheduled"
                ? "bg-stone-900 text-white"
                : "text-stone-700 hover:bg-stone-100",
            )}
          >
            Scheduled Itinerary ({filteredScheduled.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("spots")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
              tab === "spots" ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100",
            )}
          >
            Explore Spots &amp; Extras ({filteredSpots.length})
          </button>
        </div>

        {tab === "scheduled" ? (
          <div className="inline-flex rounded-xl border border-stone-300 bg-white p-1">
            <button
              type="button"
              onClick={() => setLayoutMode("grouped")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold",
                layoutMode === "grouped" ? "bg-stone-900 text-white" : "text-stone-700",
              )}
            >
              <List className="h-3.5 w-3.5" /> By Stop
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("grid")}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold",
                layoutMode === "grid" ? "bg-stone-900 text-white" : "text-stone-700",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
          </div>
        ) : null}
      </div>

      {/* Filter Bar */}
      <Card className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSpotVisibleCount(SPOTS_PAGE_SIZE);
              }}
              placeholder={
                tab === "scheduled"
                  ? "Search waterfalls, temples, sunrise, parties..."
                  : "Search caves, viewpoints, detours, guitar..."
              }
              className="h-10 w-full rounded-xl border border-stone-300 bg-stone-50 pl-9 pr-3 text-xs text-stone-950 outline-none focus:border-stone-900 focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-900"
          >
            <option value="ALL">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {tab === "scheduled" ? (
            <select
              aria-label="Filter by completion"
              value={doneFilter}
              onChange={(e) => setDoneFilter(e.target.value as "ALL" | "TODO" | "DONE")}
              className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-900"
            >
              <option value="ALL">All Status</option>
              <option value="TODO">To Do Only</option>
              <option value="DONE">Done Only</option>
            </select>
          ) : (
            <select
              aria-label="Filter by spot status"
              value={spotStatusFilter}
              onChange={(e) => setSpotStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium text-stone-900"
            >
              <option value="ALL">All Status</option>
              <option value="PLANNED">Planned</option>
              <option value="WISHLIST">Wishlist</option>
              <option value="VISITED">Visited</option>
              <option value="SKIPPED">Skipped</option>
            </select>
          )}
        </div>

        {tab === "scheduled" ? (
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            <button
              type="button"
              onClick={() => setHideTransit((v) => !v)}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                hideTransit
                  ? "border-amber-600 bg-amber-100 text-amber-950"
                  : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
              )}
            >
              {hideTransit ? "Transit Hidden" : "Hide Transit"}
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                categoryFilter === "ALL"
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
              )}
            >
              All Categories
            </button>
            {CATEGORY_KEYS.map((key) => {
              const meta = ACTIVITY_CATEGORY_META[key];
              const active = categoryFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategoryFilter(active ? "ALL" : key)}
                  className={cn(
                    "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
                  )}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {(
              [
                { key: "ALL", label: "All Spots" },
                { key: "NATURE", label: "Nature & Caves" },
                { key: "TEMPLES", label: "Temples & Culture" },
                { key: "EXTRAS", label: "Extraordinary" },
                { key: "DETOURS", label: "Off-Route Detours" },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setSpotLayerFilter(pill.key);
                  setSpotVisibleCount(SPOTS_PAGE_SIZE);
                }}
                className={cn(
                  "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  spotLayerFilter === pill.key
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100",
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Main Content */}
      {tab === "scheduled" ? (
        filteredScheduled.length === 0 ? (
          <Card className="p-8 text-center text-sm text-stone-600">
            No scheduled activities match your filters.
          </Card>
        ) : layoutMode === "grouped" ? (
          <div className="space-y-4">
            {groupedByStop.map((group) => (
              <Card key={group.stopId} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <CountryBadge countryCode={group.countryCode} />
                    <h2 className="font-serif text-base font-semibold text-stone-950">
                      {group.stopTitle}
                    </h2>
                    <span className="font-mono text-xs text-stone-500">
                      {formatHumanDate(group.firstDate)}
                    </span>
                  </div>
                  {group.stopSlug ? (
                    <Link
                      href={`/itinerary?stop=${group.stopSlug}`}
                      className="text-xs font-semibold text-sky-800 hover:underline"
                    >
                      Open stop →
                    </Link>
                  ) : null}
                </div>
                <div className="divide-y divide-stone-100">
                  {group.items.map((row) => renderScheduledCard(row, true))}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredScheduled.map((row) => renderScheduledCard(row, false))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {filteredSpots.length === 0 ? (
            <Card className="p-8 text-center text-sm text-stone-600">
              No route spots match your filters.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSpots.slice(0, spotVisibleCount).map((spot) => {
                const layerMeta = MAP_LAYER_META[spot.layer as MapLayerKeyValue];
                const priceMeta = PRICE_TIER_META[spot.priceTier as PinPriceTierValue];
                const isBusy = busyId === spot.id;

                return (
                  <Card key={spot.id} className="flex flex-col overflow-hidden">
                    {spot.imageUrl ? (
                      <SpotThumbnail
                        src={spot.imageUrl}
                        alt={spot.name}
                        fallbackEmoji={layerMeta?.emoji ?? "📍"}
                        variant="hero"
                        className="h-36 rounded-none border-0 border-b border-stone-200"
                      />
                    ) : (
                      <div className="flex h-24 items-center justify-center border-b border-stone-200 bg-stone-100 text-3xl">
                        {layerMeta?.emoji ?? "📍"}
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-800">
                            {layerMeta?.emoji} {layerMeta?.shortLabel}
                          </span>
                          {spot.countryCode ? <CountryBadge countryCode={spot.countryCode} /> : null}
                          {spot.priceLabel ? (
                            <span
                              className={cn(
                                "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                                priceMeta.badgeClass,
                              )}
                            >
                              {spot.priceLabel}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="font-serif text-base font-semibold leading-snug text-stone-950">
                          {spot.name}
                        </h3>
                        {spot.description ? (
                          <p className="line-clamp-2 text-xs text-stone-600">{spot.description}</p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => cycleSpotStatus(spot)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors",
                            spot.status === "VISITED"
                              ? "border-emerald-700 bg-emerald-700 text-white"
                              : spot.status === "WISHLIST"
                                ? "border-violet-700 bg-violet-700 text-white"
                                : spot.status === "SKIPPED"
                                  ? "border-stone-300 bg-stone-100 text-stone-500"
                                  : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
                          )}
                          title="Tap to cycle status"
                        >
                          {spot.status}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/map?pin=${spot.slug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                          >
                            <MapIcon className="h-3 w-3" /> Map
                          </Link>
                          <a
                            href={buildDirectionsUrl({
                              lat: spot.lat,
                              lng: spot.lng,
                              label: spot.name,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-800"
                          >
                            <Navigation className="h-3 w-3" /> Go
                          </a>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {filteredSpots.length > spotVisibleCount ? (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSpotVisibleCount((c) => c + SPOTS_PAGE_SIZE)}
                className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-900 hover:bg-stone-100"
              >
                Show {Math.min(SPOTS_PAGE_SIZE, filteredSpots.length - spotVisibleCount)} more (
                {filteredSpots.length - spotVisibleCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setSpotVisibleCount(filteredSpots.length)}
                className="rounded-xl px-3 py-2 text-xs font-medium text-stone-600 hover:text-stone-950"
              >
                Show all {filteredSpots.length}
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* Add Activity Modal */}
      {addModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl border border-stone-300 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif text-lg font-semibold text-stone-950">Add Trip Activity</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateActivity} className="mt-4 space-y-3">
              <label className="block space-y-1 text-xs font-medium text-stone-700">
                Trip Day *
                <select
                  required
                  value={newDayId}
                  onChange={(e) => setNewDayId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-950"
                >
                  {initialData.dayOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      D{d.dayNumber} · {d.date} — {d.stopTitle}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs font-medium text-stone-700">
                Activity Title *
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Sunrise viewpoint hike"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Category
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ActivityCategoryKey)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-950"
                  >
                    {CATEGORY_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {ACTIVITY_CATEGORY_META[key].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Time Slot (Optional)
                  <input
                    type="text"
                    value={newTimeSlot}
                    onChange={(e) => setNewTimeSlot(e.target.value)}
                    placeholder="07:30"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Est. Cost (€, Optional)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newEurCost}
                    onChange={(e) => setNewEurCost(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm text-stone-950"
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Warning / Note (Optional)
                  <input
                    type="text"
                    value={newWarning}
                    onChange={(e) => setNewWarning(e.target.value)}
                    placeholder="Cash only / bring headlamp"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {isCreating ? "Adding..." : "Add Activity"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
