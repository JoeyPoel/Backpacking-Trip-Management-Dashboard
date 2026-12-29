"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  BedDouble,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  ExternalLink,
  MapPin,
  Map as MapIcon,
  Navigation,
  Pin,
  Plane,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Train,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import {
  CURRENCY_LABELS,
  convertFromEur,
  convertToEur,
  countryDefaultCurrency,
  formatEur,
  formatLocalCurrency,
  type SupportedCurrency,
} from "@/lib/fx";
import {
  enqueueOfflineAction,
  getOfflineQueue,
  getPinnedStopSlug,
  loadRoadSnapshot,
  removeOfflineQueueItem,
  saveRoadSnapshot,
  setPinnedStopSlug,
} from "@/lib/offline-pocket";
import {
  computeStopPivot,
  findNextLockedFlightCollision,
  type PivotAction,
} from "@/lib/road-pivot";
import { RouteMapEmbed } from "@/components/map/RouteMapEmbed";
import { SpotThumbnail } from "@/components/map/SpotThumbnail";
import { MAP_LAYER_META, type MapLayerKeyValue } from "@/lib/kml-parser";
import { buildDirectionsUrl, distanceKm, type MapPointFocus } from "@/lib/map-links";
import { formatHumanRange } from "@/lib/destination-media";
import { cn, parseStringArray } from "@/lib/utils";
import type { RoadModeData } from "@/server/services/road";

const PlanBSheet = dynamic(
  () => import("./PlanBSheet").then((mod) => mod.PlanBSheet),
  { ssr: false },
);
const QuickExpenseSheet = dynamic(
  () => import("./QuickExpenseSheet").then((mod) => mod.QuickExpenseSheet),
  { ssr: false },
);

type ActivityCategoryValue = RoadModeData["days"][number]["activities"][number]["category"];

/**
 * Mobile-first On-the-Road Companion (`/today`) with giant touch targets,
 * one-tap plan pivots, offline pocket cache, offline sync outbox, and FX calculator.
 */
export function RoadModeClient({ initialData }: { initialData: RoadModeData }) {
  const router = useRouter();
  const [data, setData] = useState<RoadModeData>(initialData);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [queueCount, setQueueCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [savedAtLabel, setSavedAtLabel] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  const [selectedStopId, setSelectedStopId] = useState<string>(() => {
    return initialData.stops[0]?.id ?? "";
  });
  const [pinnedSlug, setPinnedSlug] = useState<string | null>(null);
  const [isLiveDay, setIsLiveDay] = useState<boolean>(false);

  // Sheets & inline editors
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [planBSheetOpen, setPlanBSheetOpen] = useState(false);
  const [editingBed, setEditingBed] = useState(false);
  const [bedName, setBedName] = useState("");
  const [bedPnr, setBedPnr] = useState("");
  const [bedAddress, setBedAddress] = useState("");
  const [newActivityTitle, setNewActivityTitle] = useState("");

  // Pivot confirmation state
  const [pivotPanelOpen, setPivotPanelOpen] = useState(false);
  const [pendingPivot, setPendingPivot] = useState<{
    action: PivotAction;
    summary: string;
    collisionText: string | null;
  } | null>(null);
  const [pivotReason, setPivotReason] = useState("");
  const [isShifting, setIsShifting] = useState(false);

  // Pocket FX calculator state
  const [fxAmount, setFxAmount] = useState("100");
  const [fxDirection, setFxDirection] = useState<"LOCAL_TO_EUR" | "EUR_TO_LOCAL">("LOCAL_TO_EUR");
  const [fxCurrency, setFxCurrency] = useState<SupportedCurrency>("THB");

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const mapSectionRef = useRef<HTMLElement | null>(null);
  const [showMapCard, setShowMapCard] = useState(true);
  const [mapFocusOverride, setMapFocusOverride] = useState<MapPointFocus | null>(null);
  const [mapForceMode, setMapForceMode] = useState<{ mode: "route" | "spot"; token: number } | null>(null);
  const [nearbyFilter, setNearbyFilter] = useState<"ALL" | "NATURE" | "TEMPLES" | "DETOURS" | "EXTRAS" | "HUBS">("ALL");

  const showToast = useCallback((message: string): void => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const persistLocalData = useCallback((updater: (prev: RoadModeData) => RoadModeData): void => {
    setData((prev) => {
      const next = updater(prev);
      saveRoadSnapshot(next.activeTrip.slug, next);
      return next;
    });
  }, []);

  const syncQueue = useCallback(async (): Promise<void> => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;
    setIsSyncing(true);
    let synced = 0;
    try {
      for (const item of queue) {
        const res = await apiRequest(item.endpoint, { method: item.method, body: item.body });
        if (res.ok) {
          removeOfflineQueueItem(item.id);
          synced += 1;
        }
      }
      const remaining = getOfflineQueue().length;
      setQueueCount(remaining);
      showToast(
        remaining === 0
          ? `Synced ${synced} offline update${synced === 1 ? "" : "s"}`
          : `Synced ${synced}, ${remaining} still queued`,
      );
      if (synced > 0) router.refresh();
    } finally {
      setIsSyncing(false);
    }
  }, [router, showToast]);

  // Sync offline snapshot & auto-pick today's stop or pinned stop on mount
  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    setQueueCount(getOfflineQueue().length);

    if (typeof navigator !== "undefined" && navigator.onLine) {
      saveRoadSnapshot(initialData.activeTrip.slug, initialData);
      setSavedAtLabel("Saved just now");
      setData(initialData);
    } else {
      const cached = loadRoadSnapshot<RoadModeData>(initialData.activeTrip.slug);
      if (cached) {
        setData(cached.payload);
        setSavedAtLabel(`Cached ${new Date(cached.savedAt).toLocaleDateString()}`);
      }
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const liveStop = initialData.stops.find(
      (s) => s.bookingStatus !== "SKIPPED" && todayIso >= s.startDate && todayIso < s.endDate,
    );
    const savedPin = getPinnedStopSlug(initialData.activeTrip.slug);
    setPinnedSlug(savedPin);

    if (liveStop) {
      setSelectedStopId(liveStop.id);
      setIsLiveDay(true);
    } else if (savedPin) {
      const pinnedStop = initialData.stops.find((s) => s.slug === savedPin);
      if (pinnedStop) setSelectedStopId(pinnedStop.id);
      setIsLiveDay(false);
    } else if (initialData.stops[0]) {
      setSelectedStopId(initialData.stops[0].id);
      setIsLiveDay(false);
    }

    const handleOnline = (): void => {
      setIsOnline(true);
      if (getOfflineQueue().length > 0) {
        void syncQueue();
      } else {
        showToast("Back online");
      }
    };
    const handleOffline = (): void => {
      setIsOnline(false);
      showToast("Offline mode — using saved pocket copy");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [initialData, showToast, syncQueue]);

  const activeStops = useMemo(
    () => data.stops.filter((s) => s.bookingStatus !== "SKIPPED"),
    [data.stops],
  );
  const currentStopIdx = Math.max(
    0,
    activeStops.findIndex((s) => s.id === selectedStopId),
  );
  const currentStop = activeStops[currentStopIdx] ?? activeStops[0] ?? data.stops[0] ?? null;

  const currentStage = useMemo(
    () => (currentStop ? (data.stages.find((st) => st.id === currentStop.stageId) ?? null) : null),
    [currentStop, data.stages],
  );

  // Sync FX currency when switching stops/countries
  useEffect(() => {
    if (!currentStop) return;
    const def = countryDefaultCurrency(currentStop.stage.countryCode);
    setFxCurrency(def);
    setFxAmount(def === "IDR" || def === "VND" || def === "LAK" ? "100000" : def === "THB" ? "500" : "20");
    setBedName(currentStop.bookedHostelName ?? "");
    setBedPnr(currentStop.bookedConfirmation ?? "");
    setBedAddress(currentStop.bookedAddress ?? "");
    setPendingPivot(null);
    setMapFocusOverride(null);
  }, [currentStop?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopDays = useMemo(
    () => (currentStop ? data.days.filter((d) => d.stopId === currentStop.id) : []),
    [currentStop, data.days],
  );

  const primaryDay = stopDays[0] ?? null;

  const warnings = useMemo(
    () => (currentStop ? parseStringArray(currentStop.operationalWarningsJson) : []),
    [currentStop],
  );

  const nextMove = useMemo(() => {
    if (!currentStop) return null;
    const nextFlight = data.flights.find((f) => f.targetDate >= currentStop.startDate);
    const nextTransit = data.transitLegs.find((tr) => tr.targetDate >= currentStop.startDate);
    if (!nextFlight && !nextTransit) return null;
    if (nextFlight && (!nextTransit || nextFlight.targetDate <= nextTransit.targetDate)) {
      return { kind: "FLIGHT" as const, flight: nextFlight };
    }
    return { kind: "TRANSIT" as const, transit: nextTransit! };
  }, [currentStop, data.flights, data.transitLegs]);

  const upcomingTodos = useMemo(() => {
    return data.todos.filter((t) => t.status !== "DONE").slice(0, 5);
  }, [data.todos]);

  const visaMargin = currentStage ? currentStage.visaLimitDays - currentStage.inclusiveCalendarDays : null;

  function handleTogglePin(): void {
    if (!currentStop) return;
    const nextPin = pinnedSlug === currentStop.slug ? null : currentStop.slug;
    setPinnedStopSlug(data.activeTrip.slug, nextPin);
    setPinnedSlug(nextPin);
    showToast(nextPin ? `Pinned ${currentStop.title} as default` : "Cleared pinned stop");
  }

  function handleJumpToToday(): void {
    const todayIso = new Date().toISOString().slice(0, 10);
    const live = activeStops.find((s) => todayIso >= s.startDate && todayIso < s.endDate);
    if (live) {
      setSelectedStopId(live.id);
      setIsLiveDay(true);
      showToast(`Jumped to ${live.title}`);
    } else if (activeStops[0]) {
      setSelectedStopId(activeStops[0].id);
      showToast(`Trip starts ${activeStops[0].startDate} — jumped to Stop 1`);
    }
  }

  function handleCopyText(label: string, text: string): void {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(`Copied ${label}: ${text}`))
        .catch((err: unknown) => {
          console.error("Clipboard copy failed:", err);
          showToast(text);
        });
    } else {
      showToast(text);
    }
  }

  function previewPivot(action: PivotAction): void {
    if (!currentStop) return;
    try {
      const result = computeStopPivot(data.stops, currentStop.id, action, 1);
      let collisionText: string | null = null;
      if (action === "EXTEND_CASCADE") {
        const hit = findNextLockedFlightCollision(data.flights, currentStop.endDate, 1);
        if (hit) {
          collisionText = `Heads up: pushes past ${hit.title} (${hit.targetDate}). Consider "+1 Night (Keep Flight)" instead.`;
        }
      }
      setPendingPivot({ action, summary: result.summary, collisionText });
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Cannot apply pivot here.");
    }
  }

  async function confirmPivot(): Promise<void> {
    if (!currentStop || !pendingPivot) return;
    setIsShifting(true);
    try {
      const res = await apiRequest<{ summary: string }>(`/api/stops/${currentStop.id}/shift`, {
        method: "POST",
        body: {
          action: pendingPivot.action,
          days: 1,
          reason: pivotReason.trim() || undefined,
        },
      });
      if (!res.ok) {
        showToast(res.error ?? "Failed to update itinerary");
        return;
      }
      setPendingPivot(null);
      setPivotReason("");
      setPivotPanelOpen(false);
      showToast(res.data?.summary ?? "Plan updated");
      router.refresh();
    } finally {
      setIsShifting(false);
    }
  }

  async function handleSaveBed(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!currentStop) return;
    const body = {
      bookedHostelName: bedName.trim() || null,
      bookedConfirmation: bedPnr.trim() || null,
      bookedAddress: bedAddress.trim() || null,
      bookingStatus: bedName.trim() ? "BOOKED" : currentStop.bookingStatus,
    };

    if (!isOnline) {
      enqueueOfflineAction({
        endpoint: `/api/stops/${currentStop.id}`,
        method: "PATCH",
        body,
        label: `Update bed for ${currentStop.title}`,
      });
      setQueueCount(getOfflineQueue().length);
      persistLocalData((prev) => ({
        ...prev,
        stops: prev.stops.map((s) => (s.id === currentStop.id ? { ...s, ...body } : s)),
      }));
      setEditingBed(false);
      showToast("Saved bed offline — will sync when online");
      return;
    }

    const res = await apiRequest(`/api/stops/${currentStop.id}`, { method: "PATCH", body });
    if (res.ok) {
      persistLocalData((prev) => ({
        ...prev,
        stops: prev.stops.map((s) => (s.id === currentStop.id ? { ...s, ...body } : s)),
      }));
      setEditingBed(false);
      showToast("Saved accommodation details");
      router.refresh();
    } else {
      showToast(res.error ?? "Failed to save bed");
    }
  }

  async function handleToggleActivity(activityId: string, current: boolean): Promise<void> {
    const nextVal = !current;
    persistLocalData((prev) => ({
      ...prev,
      days: prev.days.map((d) => ({
        ...d,
        activities: d.activities.map((a) =>
          a.id === activityId ? { ...a, isCompleted: nextVal } : a,
        ),
      })),
    }));

    if (!isOnline) {
      enqueueOfflineAction({
        endpoint: `/api/activities/${activityId}`,
        method: "PATCH",
        body: { isCompleted: nextVal },
        label: "Toggle activity done",
      });
      setQueueCount(getOfflineQueue().length);
      return;
    }

    const res = await apiRequest(`/api/activities/${activityId}`, {
      method: "PATCH",
      body: { isCompleted: nextVal },
    });
    if (!res.ok) showToast("Could not save activity check");
  }

  async function handleAddActivity(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!primaryDay || !newActivityTitle.trim()) return;
    const title = newActivityTitle.trim();
    const res = await apiRequest<{
      activity: {
        id: string;
        title: string;
        category: ActivityCategoryValue;
        isCompleted: boolean;
      };
    }>("/api/activities", {
      method: "POST",
      body: { dayId: primaryDay.id, title, category: "SIGHT" },
    });
    if (res.ok && res.data?.activity) {
      persistLocalData((prev) => ({
        ...prev,
        days: prev.days.map((d) =>
          d.id === primaryDay.id
            ? {
                ...d,
                activities: [
                  ...d.activities,
                  {
                    id: res.data!.activity.id,
                    timeSlot: null,
                    title: res.data!.activity.title,
                    category: res.data!.activity.category,
                    eurCost: null,
                    operationalWarning: null,
                    isCompleted: false,
                  },
                ],
              }
            : d,
        ),
      }));
      setNewActivityTitle("");
      showToast("Added to today");
    } else {
      showToast(res.error ?? "Could not add activity");
    }
  }

  async function handleToggleTodo(todoId: string): Promise<void> {
    persistLocalData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === todoId ? { ...t, status: "DONE" } : t)),
    }));

    if (!isOnline) {
      enqueueOfflineAction({
        endpoint: `/api/todos/${todoId}`,
        method: "PATCH",
        body: { status: "DONE" },
        label: "Complete T-72h task",
      });
      setQueueCount(getOfflineQueue().length);
      return;
    }

    const res = await apiRequest(`/api/todos/${todoId}`, {
      method: "PATCH",
      body: { status: "DONE" },
    });
    if (res.ok) showToast("Task marked DONE");
    else showToast(res.error ?? "Could not update task");
  }

  async function handleSubmitQuickExpense(payload: {
    title: string;
    pillar: "PRE_TRIP_FIXED" | "INTRA_ASIA_TRANSPORT" | "HEADLINE_ACTIVITIES" | "DAILY_LIVING_ATM";
    localAmount: number;
    localCurrency: SupportedCurrency;
    countryCode: string;
    isPaid: boolean;
  }): Promise<void> {
    const eurVal = convertToEur(payload.localAmount, payload.localCurrency);
    if (!isOnline) {
      enqueueOfflineAction({
        endpoint: "/api/budget/items",
        method: "POST",
        body: payload,
        label: `Expense: ${payload.title}`,
      });
      setQueueCount(getOfflineQueue().length);
      showToast(`Queued offline: ${formatEur(eurVal)}`);
      return;
    }

    const res = await apiRequest("/api/budget/items", { method: "POST", body: payload });
    if (res.ok) {
      showToast(`Logged ${formatLocalCurrency(payload.localAmount, payload.localCurrency)} (${formatEur(eurVal)})`);
      router.refresh();
    } else {
      showToast(res.error ?? "Failed to log expense");
    }
  }

  const nearbySpots = useMemo(() => {
    if (!currentStop || currentStop.lat == null || currentStop.lng == null) return [];
    const baseLat = currentStop.lat;
    const baseLng = currentStop.lng;
    const pins = data.mapPins ?? [];
    return pins
      .filter((p) => {
        if (p.layer === "MAIN_STOPS") return false;
        if (nearbyFilter === "NATURE" && p.layer !== "CAVES_NATURE") return false;
        if (nearbyFilter === "TEMPLES" && p.layer !== "TEMPLES_CULTURE") return false;
        if (nearbyFilter === "DETOURS" && p.layer !== "OFF_ROUTE_DETOURS") return false;
        if (nearbyFilter === "EXTRAS" && !p.layer.startsWith("EXTRA_")) return false;
        if (nearbyFilter === "HUBS" && p.layer !== "DEPARTURE_HUBS") return false;
        return true;
      })
      .map((p) => ({
        ...p,
        km: distanceKm(baseLat, baseLng, p.lat, p.lng),
      }))
      .filter((p) => p.km <= 50)
      .sort((a, b) => a.km - b.km)
      .slice(0, 12);
  }, [currentStop, data.mapPins, nearbyFilter]);

  const activeMapFocus: MapPointFocus | null =
    mapFocusOverride ??
    (currentStop
      ? {
          title: currentStop.title,
          lat: currentStop.lat,
          lng: currentStop.lng,
          address: currentStop.bookedAddress,
        }
      : null);

  function jumpToRouteMap(): void {
    setShowMapCard(true);
    window.setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  const fxInputVal = Number.parseFloat(fxAmount) || 0;
  const fxResultText =
    fxDirection === "LOCAL_TO_EUR"
      ? formatEur(convertToEur(fxInputVal, fxCurrency))
      : formatLocalCurrency(convertFromEur(fxInputVal, fxCurrency), fxCurrency);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Compact Toast Notification */}
      {toast ? (
        <div className="fixed inset-x-4 top-16 z-40 mx-auto max-w-md rounded-2xl bg-stone-950 px-4 py-3 text-center text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      ) : null}

      {/* Top Status Bar: Online / Offline Pocket Copy / Sync Outbox */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-300 bg-white px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
              isOnline ? "bg-emerald-700 text-white" : "bg-amber-400 text-stone-950",
            )}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {isOnline ? "Online" : "Offline"}
          </span>
          {savedAtLabel ? (
            <span className="text-[11px] font-medium text-stone-600">{savedAtLabel}</span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {queueCount > 0 ? (
            <button
              type="button"
              disabled={!isOnline || isSyncing}
              onClick={syncQueue}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-amber-500 px-2.5 text-[11px] font-bold text-stone-950 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")} />
              Sync ({queueCount})
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleJumpToToday}
            className="min-h-[34px] rounded-xl border border-stone-300 bg-stone-50 px-2.5 text-[11px] font-semibold text-stone-900 hover:bg-stone-100"
          >
            Today
          </button>
        </div>
      </div>

      {/* Giant One-Thumb Stop Navigator (supports horizontal swipe left/right) */}
      {currentStop ? (
        <section
          className="overflow-hidden rounded-3xl border border-stone-300 bg-white shadow-sm"
          onTouchStart={(e: TouchEvent<HTMLElement>) => {
            const touch = e.touches[0];
            if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(e: TouchEvent<HTMLElement>) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            const touch = e.changedTouches[0];
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            const dy = touch.clientY - start.y;
            if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
            if (dx < 0 && currentStopIdx < activeStops.length - 1) {
              setSelectedStopId(activeStops[currentStopIdx + 1]!.id);
            } else if (dx > 0 && currentStopIdx > 0) {
              setSelectedStopId(activeStops[currentStopIdx - 1]!.id);
            }
          }}
        >
          <div className="flex items-center gap-1.5 border-b border-stone-200 bg-stone-50 p-2">
            <button
              type="button"
              disabled={currentStopIdx <= 0}
              onClick={() => setSelectedStopId(activeStops[currentStopIdx - 1]!.id)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-stone-300 bg-white text-stone-900 active:scale-95 disabled:opacity-35"
              aria-label="Previous stop"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <select
              aria-label="Select current stop"
              value={currentStop.id}
              onChange={(e) => setSelectedStopId(e.target.value)}
              className="h-12 min-w-0 flex-1 rounded-2xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-950 focus:border-stone-900 focus:outline-none"
            >
              {activeStops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.startDate.slice(5)})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={currentStopIdx >= activeStops.length - 1}
              onClick={() => setSelectedStopId(activeStops[currentStopIdx + 1]!.id)}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-stone-300 bg-white text-stone-900 active:scale-95 disabled:opacity-35"
              aria-label="Next stop"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4 p-4">
            {/* Stop Headline & Visa Pill */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-stone-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {isLiveDay ? "LIVE TODAY" : "ROAD VIEW"}
                  </span>
                  <span className="rounded-md border border-stone-300 bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-800">
                    {currentStop.stage.countryCode} · {currentStop.nights}n
                  </span>
                  {visaMargin !== null ? (
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 font-mono text-[11px] font-bold",
                        visaMargin <= 2 ? "bg-amber-300 text-stone-950" : "bg-emerald-100 text-emerald-900",
                      )}
                    >
                      Visa +{visaMargin}d
                    </span>
                  ) : null}
                </div>
                <h1 className="mt-1.5 font-serif text-2xl font-bold leading-tight text-stone-950">
                  {currentStop.title}
                </h1>
                <p className="mt-0.5 text-xs font-medium text-stone-600">
                  {formatHumanRange(currentStop.startDate, currentStop.endDate)} · {currentStop.location}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const lines = [
                      `${currentStop.title} (${formatHumanRange(currentStop.startDate, currentStop.endDate)})`,
                      currentStop.location,
                      currentStop.bookedHostelName ? `Stay: ${currentStop.bookedHostelName}` : null,
                      currentStop.bookedAddress ? `Address: ${currentStop.bookedAddress}` : null,
                      currentStop.bookedConfirmation ? `Ref: ${currentStop.bookedConfirmation}` : null,
                    ].filter(Boolean);
                    handleCopyText("Stop Summary", lines.join("\n"));
                  }}
                  className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-2xl border border-stone-300 bg-stone-50 text-stone-700 active:scale-95"
                  aria-label="Copy stop summary for WhatsApp"
                  title="Copy stop summary"
                >
                  <Share2 className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePin}
                  className={cn(
                    "flex h-11 w-11 touch-manipulation items-center justify-center rounded-2xl border transition-colors active:scale-95",
                    pinnedSlug === currentStop.slug
                      ? "border-amber-600 bg-amber-100 text-amber-900"
                      : "border-stone-300 bg-stone-50 text-stone-600",
                  )}
                  aria-label="Pin this stop as default"
                  title="Pin as my current location"
                >
                  <Pin className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* 3 Primary Giant 1-Tap Action Buttons */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={jumpToRouteMap}
                className="flex min-h-[54px] touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl bg-sky-700 px-2 py-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <MapIcon className="h-4.5 w-4.5" />
                Route Map
              </button>
              <button
                type="button"
                onClick={() => setExpenseSheetOpen(true)}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl bg-emerald-700 px-2 py-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <Wallet className="h-4.5 w-4.5" />
                Log €
              </button>
              <button
                type="button"
                onClick={() => setPlanBSheetOpen(true)}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl bg-rose-700 px-2 py-2 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                <ShieldAlert className="h-4.5 w-4.5" />
                Plan B
              </button>
            </div>

            {/* Critical Stop Warnings */}
            {warnings.length > 0 ? (
              <div className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 p-3">
                {warnings.map((w, idx) => (
                  <p key={idx} className="flex items-start gap-2 text-xs font-semibold text-amber-950">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            ) : null}

            {/* Booked Bed & PNR Card */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5">
              {!editingBed ? (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-600">
                      <BedDouble className="h-3.5 w-3.5" /> Stay &amp; Check-In
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-stone-950">
                      {currentStop.bookedHostelName || "Not booked yet"}
                    </p>
                    {currentStop.bookedAddress ? (
                      <p className="mt-0.5 text-xs text-stone-600">{currentStop.bookedAddress}</p>
                    ) : null}
                    {currentStop.bookedConfirmation ? (
                      <button
                        type="button"
                        onClick={() => handleCopyText("PNR", currentStop.bookedConfirmation!)}
                        className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs font-bold text-stone-950 active:scale-95"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {currentStop.bookedConfirmation}
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingBed(true)}
                    className="min-h-[36px] shrink-0 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-900"
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveBed} className="space-y-2.5">
                  <input
                    type="text"
                    value={bedName}
                    onChange={(e) => setBedName(e.target.value)}
                    placeholder="Hostel / hotel name"
                    className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-950"
                  />
                  <input
                    type="text"
                    value={bedPnr}
                    onChange={(e) => setBedPnr(e.target.value)}
                    placeholder="Booking ref / confirmation code"
                    className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 font-mono text-sm text-stone-950"
                  />
                  <input
                    type="text"
                    value={bedAddress}
                    onChange={(e) => setBedAddress(e.target.value)}
                    placeholder="Street address (for Google Maps pin)"
                    className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-950"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="h-11 flex-1 rounded-xl bg-stone-900 text-xs font-bold text-white"
                    >
                      Save Bed
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBed(false)}
                      className="h-11 rounded-xl border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* "Plan Changed?" One-Tap Pivot Strip */}
            <div className="space-y-2.5 rounded-2xl border border-stone-300 bg-stone-950 p-3.5 text-white">
              <button
                type="button"
                onClick={() => setPivotPanelOpen((v) => !v)}
                className="flex min-h-[36px] w-full items-center justify-between text-left"
              >
                <span className="text-sm font-bold">Plan Changed? Adjust This Stop</span>
                <span className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                  {pivotPanelOpen ? "Hide" : "Pivot"}
                </span>
              </button>

              {pivotPanelOpen ? (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => previewPivot("EXTEND_ABSORB")}
                      className="min-h-[48px] rounded-xl bg-emerald-600 px-3 py-2 text-left text-xs font-bold text-white active:scale-95"
                    >
                      +1 Night
                      <span className="block text-[10px] font-medium text-emerald-100">
                        Keep flights locked
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => previewPivot("EXTEND_CASCADE")}
                      className="min-h-[48px] rounded-xl bg-amber-500 px-3 py-2 text-left text-xs font-bold text-stone-950 active:scale-95"
                    >
                      +1 Night
                      <span className="block text-[10px] font-medium text-stone-900">
                        Push later stops +1d
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => previewPivot("SHORTEN")}
                      className="min-h-[48px] rounded-xl bg-stone-800 px-3 py-2 text-left text-xs font-bold text-white active:scale-95"
                    >
                      -1 Night
                      <span className="block text-[10px] font-medium text-stone-300">
                        Leave 1 day earlier
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => previewPivot("SKIP")}
                      className="min-h-[48px] rounded-xl bg-rose-700 px-3 py-2 text-left text-xs font-bold text-white active:scale-95"
                    >
                      Skip Stop
                      <span className="block text-[10px] font-medium text-rose-100">
                        Pull rest forward
                      </span>
                    </button>
                  </div>

                  {pendingPivot ? (
                    <div className="space-y-2.5 rounded-xl bg-white p-3 text-stone-950">
                      <p className="text-xs font-bold">{pendingPivot.summary}</p>
                      {pendingPivot.collisionText ? (
                        <p className="rounded-lg bg-rose-100 px-2.5 py-2 text-xs font-semibold text-rose-900">
                          {pendingPivot.collisionText}
                        </p>
                      ) : null}
                      <input
                        type="text"
                        value={pivotReason}
                        onChange={(e) => setPivotReason(e.target.value)}
                        placeholder="Optional reason (e.g., Ferry canceled due to swell)"
                        className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs text-stone-950"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isShifting || !isOnline}
                          onClick={confirmPivot}
                          className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-stone-950 text-xs font-bold text-white disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {isShifting ? "Updating..." : isOnline ? "Confirm Shift" : "Need Signal"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingPivot(null)}
                          className="inline-flex h-10 items-center justify-center rounded-lg border border-stone-300 px-3 text-xs font-semibold text-stone-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* Inline Mobile Route Map & Nearby KML Spots */}
      {currentStop ? (
        <section
          ref={mapSectionRef}
          className="scroll-mt-20 space-y-3 rounded-2xl border border-stone-300 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-1.5 font-serif text-base font-bold text-stone-950">
                <MapIcon className="h-4 w-4 text-sky-700" />
                Route Map &amp; Nearby Spots
              </h2>
              <p className="text-[11px] font-medium text-stone-600">
                Toggle Full Route (My Maps) or zoomed Spot Map · swipe page safely
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMapCard((v) => !v)}
              className="min-h-[34px] shrink-0 rounded-xl border border-stone-300 bg-stone-50 px-2.5 text-xs font-semibold text-stone-800"
            >
              {showMapCard ? "Hide" : "Show"}
            </button>
          </div>

          {showMapCard ? (
            <>
              <RouteMapEmbed
                focus={activeMapFocus}
                defaultMode="route"
                heightClass="h-[290px] sm:h-[360px]"
                isOffline={!isOnline}
                forceMode={mapForceMode}
              />

              {mapFocusOverride ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs">
                  <span className="truncate font-semibold text-sky-950">
                    Focused: {mapFocusOverride.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMapFocusOverride(null)}
                    className="shrink-0 font-bold text-sky-800 hover:underline"
                  >
                    Back to stop
                  </button>
                </div>
              ) : null}

              {/* Nearby KML Spots within 50 km */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    Nearby Spots (≤50 km · {nearbySpots.length})
                  </p>
                </div>

                <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
                  {(
                    [
                      { key: "ALL", label: "All" },
                      { key: "NATURE", label: "Nature" },
                      { key: "TEMPLES", label: "Temples" },
                      { key: "DETOURS", label: "Detours" },
                      { key: "EXTRAS", label: "Extras" },
                      { key: "HUBS", label: "Hubs" },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => setNearbyFilter(chip.key)}
                      className={cn(
                        "min-h-[34px] shrink-0 touch-manipulation rounded-xl border px-3 text-xs font-semibold transition-colors",
                        nearbyFilter === chip.key
                          ? "border-stone-900 bg-stone-900 text-white"
                          : "border-stone-300 bg-stone-50 text-stone-800",
                      )}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {nearbySpots.length === 0 ? (
                  <p className="rounded-xl bg-stone-50 px-3 py-4 text-center text-xs text-stone-600">
                    No matching pins within 50 km of {currentStop.title}.
                  </p>
                ) : (
                  <div className="max-h-[300px] divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200">
                    {nearbySpots.map((spot) => {
                      const layerMeta = MAP_LAYER_META[spot.layer as MapLayerKeyValue];
                      return (
                        <div
                          key={spot.id}
                          className="flex items-center justify-between gap-2.5 px-3 py-2.5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <SpotThumbnail
                              src={spot.imageUrl}
                              alt={spot.name}
                              fallbackEmoji={layerMeta?.emoji ?? "📍"}
                              variant="thumb"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-stone-950">
                                {spot.name}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-stone-600">
                                {spot.km.toFixed(1)} km
                                {spot.priceLabel ? ` · ${spot.priceLabel}` : ""}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMapFocusOverride({
                                  title: spot.name,
                                  lat: spot.lat,
                                  lng: spot.lng,
                                });
                                setMapForceMode({ mode: "spot", token: Date.now() });
                              }}
                              className="min-h-[34px] touch-manipulation rounded-lg border border-stone-300 bg-white px-2.5 text-[11px] font-semibold text-stone-900 active:scale-95"
                            >
                              Show
                            </button>
                            <a
                              href={buildDirectionsUrl({
                                lat: spot.lat,
                                lng: spot.lng,
                                label: spot.name,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[34px] touch-manipulation items-center gap-1 rounded-lg bg-sky-700 px-2.5 text-[11px] font-bold text-white active:scale-95"
                            >
                              <Navigation className="h-3 w-3" />
                              Go
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      {/* Next Move Card (Upcoming Flight or Transit Leg) */}
      {nextMove ? (
        <section className="rounded-2xl border border-stone-300 bg-white p-4 shadow-sm">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-800">
            {nextMove.kind === "FLIGHT" ? (
              <Plane className="h-3.5 w-3.5" />
            ) : (
              <Train className="h-3.5 w-3.5" />
            )}
            Next Move
          </p>
          {nextMove.kind === "FLIGHT" ? (
            <div className="mt-1.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-stone-950">{nextMove.flight.title}</p>
                <span className="shrink-0 rounded-md bg-sky-100 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-900">
                  {nextMove.flight.targetDate.slice(5)}
                </span>
              </div>
              <p className="text-xs text-stone-700">
                {nextMove.flight.airline}
                {nextMove.flight.flightNumber ? ` ${nextMove.flight.flightNumber}` : ""} ·{" "}
                {nextMove.flight.targetTimeWindow}
              </p>
              <p className="text-xs font-medium text-stone-800">{nextMove.flight.baggageRule}</p>
              {nextMove.flight.pnrCode ? (
                <button
                  type="button"
                  onClick={() => handleCopyText("Flight PNR", nextMove.flight.pnrCode!)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 font-mono text-xs font-bold text-stone-950"
                >
                  <Copy className="h-3.5 w-3.5" /> {nextMove.flight.pnrCode}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="mt-1.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-stone-950">{nextMove.transit.title}</p>
                <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-bold text-stone-900">
                  {nextMove.transit.targetDate.slice(5)}
                </span>
              </div>
              <p className="text-xs text-stone-700">
                {nextMove.transit.departureHub} → {nextMove.transit.arrivalHub} ·{" "}
                {nextMove.transit.scheduleText}
              </p>
              {nextMove.transit.criticalWarning ? (
                <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
                  {nextMove.transit.criticalWarning}
                </p>
              ) : null}
              {nextMove.transit.bookingUrl ? (
                <a
                  href={nextMove.transit.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:underline"
                >
                  Open booking portal <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>
          )}
        </section>
      ) : null}

      {/* Today's Activities Checklist */}
      {primaryDay ? (
        <section className="space-y-2.5 rounded-2xl border border-stone-300 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-base font-bold text-stone-950">
              {primaryDay.dayOfWeek} · {primaryDay.date.slice(5)} Checklist
            </h2>
            <span className="font-mono text-[11px] font-semibold text-stone-600">
              <MapPin className="mr-0.5 inline h-3 w-3" />
              {stopDays.length}d here
            </span>
          </div>

          <div className="divide-y divide-stone-100">
            {stopDays.flatMap((d) =>
              d.activities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleToggleActivity(act.id, act.isCompleted)}
                  className="flex min-h-[48px] w-full items-start gap-3 py-2.5 text-left active:bg-stone-50"
                >
                  {act.isCompleted ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        act.isCompleted ? "text-stone-400 line-through" : "text-stone-950",
                      )}
                    >
                      {act.timeSlot ? (
                        <span className="mr-1.5 font-mono text-xs font-bold text-stone-500">
                          {act.timeSlot}
                        </span>
                      ) : null}
                      {act.title}
                    </p>
                    {act.operationalWarning ? (
                      <p className="mt-0.5 text-xs font-semibold text-amber-800">
                        {act.operationalWarning}
                      </p>
                    ) : null}
                  </div>
                </button>
              )),
            )}
          </div>

          {isOnline ? (
            <form onSubmit={handleAddActivity} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newActivityTitle}
                onChange={(e) => setNewActivityTitle(e.target.value)}
                placeholder="+ Add spontaneous plan..."
                className="h-11 min-w-0 flex-1 rounded-xl border border-stone-300 px-3 text-sm text-stone-950 focus:border-stone-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newActivityTitle.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white disabled:opacity-40"
                aria-label="Add activity"
              >
                <Plus className="h-5 w-5" />
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {/* Upcoming T-72h Border & Urgent Tasks */}
      {upcomingTodos.length > 0 ? (
        <section className="space-y-2 rounded-2xl border border-stone-300 bg-white p-4 shadow-sm">
          <h2 className="font-serif text-base font-bold text-stone-950">Upcoming T-72h &amp; Critical</h2>
          <div className="divide-y divide-stone-100">
            {upcomingTodos.map((t) => (
              <div key={t.id} className="flex items-start gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => handleToggleTodo(t.id)}
                  className="mt-0.5 shrink-0 text-stone-400 hover:text-emerald-700"
                  aria-label={`Mark ${t.title} done`}
                >
                  <Circle className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-stone-950">{t.title}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                    <span className="font-mono">{t.windowLabel}</span>
                    {t.linkedUrl ? (
                      <a
                        href={t.linkedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-sky-800 hover:underline"
                      >
                        Portal <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 100% Offline Pocket Currency Converter */}
      <section className="space-y-3 rounded-2xl border border-stone-300 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-base font-bold text-stone-950">
            Pocket FX Calculator (Offline)
          </h2>
          <button
            type="button"
            onClick={() =>
              setFxDirection((d) => (d === "LOCAL_TO_EUR" ? "EUR_TO_LOCAL" : "LOCAL_TO_EUR"))
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-stone-300 bg-stone-50 px-2.5 text-xs font-semibold text-stone-900"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {fxDirection === "LOCAL_TO_EUR" ? `${fxCurrency} → EUR` : `EUR → ${fxCurrency}`}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <input
            type="number"
            inputMode="decimal"
            value={fxAmount}
            onChange={(e) => setFxAmount(e.target.value)}
            aria-label="Amount to convert"
            className="col-span-2 h-12 rounded-xl border border-stone-300 px-3 font-mono text-lg font-bold text-stone-950 focus:border-stone-900 focus:outline-none"
          />
          <select
            value={fxCurrency}
            onChange={(e) => setFxCurrency(e.target.value as SupportedCurrency)}
            aria-label="Local currency"
            className="h-12 rounded-xl border border-stone-300 bg-white px-2 font-mono text-xs font-bold text-stone-950"
          >
            {(["THB", "SGD", "IDR", "USD", "VND", "LAK", "MYR", "GBP"] as const).map((c) => (
              <option key={c} value={c}>
                {CURRENCY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-stone-100 px-4 py-3">
          <span className="text-xs font-semibold text-stone-600">Approx. value</span>
          <span className="font-mono text-xl font-bold text-stone-950">{fxResultText}</span>
        </div>
      </section>

      {expenseSheetOpen ? (
        <QuickExpenseSheet
          isOpen={expenseSheetOpen}
          defaultCurrency={fxCurrency}
          countryCode={currentStop?.stage.countryCode ?? "TH"}
          isOffline={!isOnline}
          onClose={() => setExpenseSheetOpen(false)}
          onSubmitExpense={handleSubmitQuickExpense}
        />
      ) : null}

      {planBSheetOpen ? (
        <PlanBSheet
          isOpen={planBSheetOpen}
          stage={currentStage}
          risks={data.risks}
          onClose={() => setPlanBSheetOpen(false)}
        />
      ) : null}
    </div>
  );
}
