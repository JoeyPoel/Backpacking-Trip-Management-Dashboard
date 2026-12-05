"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  Footprints,
  Landmark,
  Music,
  Plane,
  Plus,
  Sparkles,
  Train,
  Waves,
} from "lucide-react";
import { JourneyTimelineRibbon } from "@/components/ui/JourneyTimelineRibbon";
import {
  Card,
  CountryBadge,
  PageHeader,
  StatusPill,
  VerificationBadge,
} from "@/components/ui/Primitives";
import {
  formatHumanDate,
  formatHumanRange,
  getCountryTheme,
  getStopMedia,
} from "@/lib/destination-media";
import { getActivityMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import { formatEur, formatLocalCurrency } from "@/lib/fx";
import { cn, parseHostelsJson, parseStringArray } from "@/lib/utils";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;
type ViewMode = "stages" | "days" | "compare";

function ActivityCategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "HIKE":
      return <Footprints className="h-3.5 w-3.5 text-emerald-700" />;
    case "PARTY":
      return <Music className="h-3.5 w-3.5 text-fuchsia-700" />;
    case "DIVE":
      return <Waves className="h-3.5 w-3.5 text-cyan-700" />;
    case "TRANSIT":
      return <Train className="h-3.5 w-3.5 text-sky-700" />;
    case "ADMIN":
      return <Compass className="h-3.5 w-3.5 text-amber-700" />;
    case "RECOVERY":
      return <Sparkles className="h-3.5 w-3.5 text-stone-600" />;
    default:
      return <Landmark className="h-3.5 w-3.5 text-orange-700" />;
  }
}

/**
 * Story-driven Master Itinerary (`/itinerary`) grouped into 4 photographic Country Stage Chapters,
 * connected vertical journey rail with destination photo cards & transit connectors,
 * 80-Day Storyline view, and 77n vs 73n comparison.
 */
export function ItineraryClient({
  data,
  initialCountry,
  initialStopSlug,
  initialView,
}: {
  data: ItineraryData;
  initialCountry?: string;
  initialStopSlug?: string;
  initialView?: string;
}) {
  const router = useRouter();
  const initialStopRecord = initialStopSlug
    ? data.stops.find((s) => s.slug === initialStopSlug)
    : (data.stops[1] ?? data.stops[0]);

  const [viewMode, setViewMode] = useState<ViewMode>(
    initialView === "days"
      ? "days"
      : initialView === "compare" && data.plans.length > 1
        ? "compare"
        : "stages",
  );
  const [countryFilter, setCountryFilter] = useState<string>(
    initialCountry &&
      data.stages.some((s) => s.countryCode.toUpperCase() === initialCountry.toUpperCase())
      ? initialCountry.toUpperCase()
      : "ALL",
  );
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [expandedStopId, setExpandedStopId] = useState<string | null>(
    initialStopRecord?.id ?? data.stops[1]?.id ?? data.stops[0]?.id ?? null,
  );
  const [savingStopId, setSavingStopId] = useState<string | null>(null);
  const [addingDayId, setAddingDayId] = useState<string | null>(null);
  const [newActTitle, setNewActTitle] = useState("");
  const [newActCategory, setNewActCategory] = useState("SIGHT");

  const [hostelDrafts, setHostelDrafts] = useState<
    Record<
      string,
      {
        bookingStatus: string;
        bookedHostelName: string;
        bookedConfirmation: string;
        bookedPriceEur: string;
        notes: string;
      }
    >
  >({});

  const isSea = data.activeTrip.slug === "sea-2027-solo";
  const is73 = isSea && data.activePlan?.slug === "alt-73n";
  const visibleDaysCount = is73 ? 76 : data.days.length;

  function stopMatchesTag(stopId: string): boolean {
    if (tagFilter === "ALL") return true;
    const stopDays = data.days.filter((d) => d.stopId === stopId);
    const cats = new Set(stopDays.flatMap((d) => d.activities.map((a) => a.category)));
    if (tagFilter === "HIKE") return cats.has("HIKE");
    if (tagFilter === "PARTY") return cats.has("PARTY");
    if (tagFilter === "SIGHT") return cats.has("SIGHT");
    if (tagFilter === "TRANSIT") return stopDays.some((d) => d.isTransitDay);
    if (tagFilter === "RECOVERY") return stopDays.some((d) => d.isBufferDay);
    return true;
  }

  const visibleStages = data.stages.filter(
    (st) => countryFilter === "ALL" || st.countryCode === countryFilter,
  );

  const filteredDays = (is73 ? data.days.slice(0, 76) : data.days).filter((day) => {
    if (countryFilter !== "ALL" && day.countryCode !== countryFilter) return false;
    if (tagFilter === "TRANSIT" && !day.isTransitDay) return false;
    if (tagFilter === "RECOVERY" && !day.isBufferDay) return false;
    if (
      (tagFilter === "HIKE" || tagFilter === "PARTY" || tagFilter === "SIGHT") &&
      !day.activities.some((a) => a.category === tagFilter)
    ) {
      return false;
    }
    return true;
  });

  function getDraft(stop: ItineraryData["stops"][number]) {
    return (
      hostelDrafts[stop.id] ?? {
        bookingStatus: stop.bookingStatus,
        bookedHostelName: stop.bookedHostelName ?? "",
        bookedConfirmation: stop.bookedConfirmation ?? "",
        bookedPriceEur: stop.bookedPriceEur != null ? String(stop.bookedPriceEur) : "",
        notes: stop.notes ?? "",
      }
    );
  }

  async function saveStopBooking(
    stopId: string,
    stop: ItineraryData["stops"][number],
  ): Promise<void> {
    setSavingStopId(stopId);
    const draft = getDraft(stop);
    try {
      const res = await fetch(withBasePath(`/api/stops/${stopId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingStatus: draft.bookingStatus,
          bookedHostelName: draft.bookedHostelName || null,
          bookedConfirmation: draft.bookedConfirmation || null,
          bookedPriceEur: draft.bookedPriceEur ? Number(draft.bookedPriceEur) : null,
          notes: draft.notes || null,
        }),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to save stop booking:", error);
    } finally {
      setSavingStopId(null);
    }
  }

  async function toggleActivity(activityId: string, current: boolean): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/activities/${activityId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted: !current }),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to toggle activity:", error);
    }
  }

  async function addActivity(dayId: string): Promise<void> {
    if (!newActTitle.trim()) return;
    try {
      const res = await fetch(withBasePath("/api/activities"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayId,
          title: newActTitle.trim(),
          category: newActCategory,
        }),
      });
      if (res.ok) {
        setNewActTitle("");
        setAddingDayId(null);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to add activity:", error);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${data.activeTrip.title} — Itinerary`}
        subtitle={
          data.activePlan?.notes ??
          `${data.activeTrip.subtitle} · ${data.activePlan?.totalNights ?? data.stages.reduce((a, s) => a + s.nights, 0)} nights`
        }
        actions={
          <div className="flex rounded-xl border border-stone-200 bg-white p-1">
            {(
              [
                { id: "stages" as const, label: "Visual Journey" },
                { id: "days" as const, label: `${visibleDaysCount}-Day Storyline` },
                ...(data.plans.length > 1
                  ? [{ id: "compare" as const, label: "77n vs 73n" }]
                  : []),
              ]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === tab.id
                    ? "bg-stone-900 text-white"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {viewMode !== "compare" ? (
        <JourneyTimelineRibbon
          tripSlug={data.activeTrip.slug}
          is73={is73}
          stages={data.stages}
          stops={data.stops.map((s) => ({
            slug: s.slug,
            title: s.title,
            startDate: s.startDate,
            nights: s.nights,
            imageUrl: s.imageUrl,
            countryCode: s.stage.countryCode,
          }))}
          days={data.days.map((d) => ({
            dayNumber: d.dayNumber,
            date: d.date,
            stopSlug: d.stop.slug,
          }))}
          dateWindowLabel={formatHumanRange(
            data.activePlan?.outboundDate ?? data.stages[0]?.entryDate ?? "",
            data.activePlan?.returnLandNlDate ??
              data.activePlan?.returnDepartDate ??
              data.stages[data.stages.length - 1]?.exitDate ??
              "",
          )}
        />
      ) : null}

      {/* Filter Bar */}
      {viewMode !== "compare" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { code: "ALL", label: `All ${data.stages.length} ${data.stages.length === 1 ? "Country" : "Countries"}` },
              ...data.stages.map((st) => {
                const stNights = is73 && st.countryCode === "ID" ? 28 : st.nights;
                return {
                  code: st.countryCode,
                  label: `${st.name} (${stNights}n)`,
                };
              }),
            ].map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCountryFilter(c.code)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  countryFilter === c.code
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: "All Tags" },
              { id: "HIKE", label: "Hikes" },
              { id: "PARTY", label: "Party" },
              { id: "SIGHT", label: "Temples / Culture" },
              { id: "TRANSIT", label: "Transit Days" },
              { id: "RECOVERY", label: "Buffer / Recovery" },
            ].map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setTagFilter(tag.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  tagFilter === tag.id
                    ? "border-stone-900 bg-stone-800 text-white"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* VIEW 1: VISUAL JOURNEY BY COUNTRY CHAPTER */}
      {viewMode === "stages" ? (
        <div className="space-y-8">
          {visibleStages.map((stage) => {
            const theme = getCountryTheme(stage.countryCode, stage.name);
            const stageStops = data.stops.filter(
              (s) => s.stageId === stage.id && stopMatchesTag(s.id),
            );
            if (stageStops.length === 0) return null;

            const used = is73 ? stage.inclusiveCalendarDays73 : stage.inclusiveCalendarDays;
            const limit = is73 ? stage.visaLimitDays73 : stage.visaLimitDays;
            const nights = is73 && stage.countryCode === "ID" ? 28 : stage.nights;

            return (
              <section key={stage.id} className="space-y-4">
                {/* Country Stage Photographic Chapter Header */}
                <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-950 text-white shadow-sm">
                  <Image
                    src={withBasePath(theme.image)}
                    alt={theme.name}
                    width={1280}
                    height={320}
                    className="h-36 w-full object-cover opacity-70 sm:h-40"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-stone-950/65 to-stone-950/25" />
                  <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CountryBadge
                          countryCode={stage.countryCode}
                          countryName={stage.name}
                        />
                        <span className="font-mono text-xs text-stone-200">
                          {formatHumanRange(stage.entryDate, stage.exitDate)} · {nights} nights
                        </span>
                      </div>
                      <span className="rounded-md bg-white/15 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md">
                        Visa: {used}/{limit}d (+{limit - used}d) · €{stage.dailyLivingRateEur}/n
                      </span>
                    </div>

                    <div>
                      <h2 className="font-serif text-xl font-medium tracking-tight text-white sm:text-2xl">
                        Stage {stage.orderIndex}: {stage.name}
                      </h2>
                      <p className="mt-0.5 line-clamp-1 text-xs text-stone-200">
                        {theme.subtitle} · {stage.arrivalCardName} ({stage.arrivalCardWindow})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Connected Vertical Journey Rail */}
                <div className="relative space-y-3 pl-4 sm:pl-6">
                  <div
                    style={{ backgroundColor: theme.barHex }}
                    className="absolute bottom-6 left-1.5 top-4 w-0.5 rounded-full opacity-35 sm:left-2.5"
                  />

                  {stageStops.map((stop, idx) => {
                    const expanded = expandedStopId === stop.id;
                    const warnings = parseStringArray(stop.operationalWarningsJson);
                    const hostels = parseHostelsJson(stop.recommendedHostelsJson);
                    const stopDays = data.days.filter((d) => d.stopId === stop.id);
                    const draft = getDraft(stop);
                    const displayNights = is73 ? stop.nights73 : stop.nights;
                    const media = getStopMedia(stop.slug, stage.countryCode, stop.imageUrl);

                    return (
                      <div key={stop.id} className="relative">
                        {/* Rail Node Dot */}
                        <span
                          style={{ backgroundColor: theme.dotHex }}
                          className="absolute -left-[15px] top-7 h-3 w-3 rounded-full ring-4 ring-[#F7F6F2] sm:-left-[19px]"
                        />

                        <Card
                          style={{ borderLeftColor: theme.borderHex }}
                          className="overflow-hidden border-l-4"
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedStopId(expanded ? null : stop.id)}
                            className="flex w-full flex-col gap-3.5 p-3.5 text-left hover:bg-stone-50/60 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3.5">
                              {/* Destination Thumbnail */}
                              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 sm:h-20 sm:w-28">
                                <Image
                                  src={withBasePath(media.image)}
                                  alt={media.alt}
                                  width={240}
                                  height={160}
                                  className="h-full w-full object-cover"
                                />
                                <span className="absolute bottom-1 left-1 rounded bg-stone-950/75 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white">
                                  {displayNights}n
                                </span>
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-stone-800">
                                    {formatHumanRange(stop.startDate, stop.endDate)}
                                  </span>
                                  {stop.isBundledNight ? (
                                    <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                                      Bundled Sleep
                                    </span>
                                  ) : null}
                                  <StatusPill value={stop.bookingStatus} />
                                  <VerificationBadge status={stop.verificationStatus} />
                                </div>

                                <h3 className="mt-1 font-serif text-base font-medium text-stone-900 sm:text-lg">
                                  {stop.title}
                                </h3>
                                <p className="text-xs text-stone-600">{media.tagline}</p>
                                <p className="mt-0.5 text-[11px] text-stone-500">
                                  {stop.bookedHostelName ? (
                                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                      <BedDouble className="h-3 w-3" /> Booked: {stop.bookedHostelName}
                                    </span>
                                  ) : (
                                    <span>{stop.priceRangeNote}</span>
                                  )}
                                </p>

                                {warnings.length > 0 ? (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {warnings.slice(0, 2).map((w) => (
                                      <span
                                        key={w}
                                        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900"
                                      >
                                        <AlertTriangle className="h-3 w-3 shrink-0 text-amber-700" />
                                        <span className="line-clamp-1">{w}</span>
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2 text-stone-400">
                              <span className="font-mono text-[11px] text-stone-500">
                                {stopDays.length}d
                              </span>
                              {expanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                          </button>

                          {expanded ? (
                            <div className="space-y-5 border-t border-stone-200 bg-[#FAF9F6] p-4 sm:p-5">
                              {is73 && stop.plan73Note ? (
                                <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
                                  <strong>73-Night Plan B Adjustment:</strong> {stop.plan73Note}
                                </div>
                              ) : null}

                              {warnings.length > 0 ? (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                                    Operational Caveats &amp; Ground Rules
                                  </p>
                                  <ul className="space-y-1">
                                    {warnings.map((w) => (
                                      <li
                                        key={w}
                                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
                                      >
                                        {w}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                {/* Verified Hostels */}
                                <div className="space-y-2">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                                    Recommended Hostels ({stop.timezone})
                                  </p>
                                  {hostels.length === 0 ? (
                                    <p className="text-xs text-stone-500">
                                      Transit / non-hostel leg.
                                    </p>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {hostels.map((h) => (
                                        <div
                                          key={h.name}
                                          className="flex items-start justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs"
                                        >
                                          <div>
                                            <p className="font-medium text-stone-900">{h.name}</p>
                                            {h.note ? (
                                              <p className="mt-0.5 text-[11px] text-rose-700">
                                                {h.note}
                                              </p>
                                            ) : null}
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <span className="font-mono text-[11px] text-stone-600">
                                              {h.priceRange}
                                            </span>
                                            {h.url ? (
                                              <a
                                                href={h.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-stone-400 hover:text-stone-900"
                                              >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                              </a>
                                            ) : null}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Editable Booked Accommodation */}
                                <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3.5">
                                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                                    My Booked Accommodation
                                  </p>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <div>
                                      <label className="block text-[11px] text-stone-500">
                                        Status
                                      </label>
                                      <select
                                        value={draft.bookingStatus}
                                        onChange={(e) =>
                                          setHostelDrafts((prev) => ({
                                            ...prev,
                                            [stop.id]: { ...draft, bookingStatus: e.target.value },
                                          }))
                                        }
                                        className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                                      >
                                        <option value="UNBOOKED">UNBOOKED</option>
                                        <option value="TARGETED">TARGETED</option>
                                        <option value="BOOKED">BOOKED</option>
                                        <option value="COMPLETED">COMPLETED</option>
                                        <option value="SKIPPED">SKIPPED</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-stone-500">
                                        Booked Hostel / Property
                                      </label>
                                      <input
                                        value={draft.bookedHostelName}
                                        onChange={(e) =>
                                          setHostelDrafts((prev) => ({
                                            ...prev,
                                            [stop.id]: {
                                              ...draft,
                                              bookedHostelName: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="e.g., Stamps Backpackers"
                                        className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-stone-500">
                                        Confirmation / PNR
                                      </label>
                                      <input
                                        value={draft.bookedConfirmation}
                                        onChange={(e) =>
                                          setHostelDrafts((prev) => ({
                                            ...prev,
                                            [stop.id]: {
                                              ...draft,
                                              bookedConfirmation: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="Booking ref"
                                        className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 font-mono text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-stone-500">
                                        Total Paid (EUR)
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={draft.bookedPriceEur}
                                        onChange={(e) =>
                                          setHostelDrafts((prev) => ({
                                            ...prev,
                                            [stop.id]: {
                                              ...draft,
                                              bookedPriceEur: e.target.value,
                                            },
                                          }))
                                        }
                                        placeholder="0.00"
                                        className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 font-mono text-xs"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-stone-500">
                                      Personal Road Notes
                                    </label>
                                    <input
                                      value={draft.notes}
                                      onChange={(e) =>
                                        setHostelDrafts((prev) => ({
                                          ...prev,
                                          [stop.id]: { ...draft, notes: e.target.value },
                                        }))
                                      }
                                      placeholder="Check-in time, locker, address..."
                                      className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                                    />
                                  </div>
                                  <div className="flex justify-end pt-1">
                                    <button
                                      type="button"
                                      disabled={savingStopId === stop.id}
                                      onClick={() => saveStopBooking(stop.id, stop)}
                                      className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                                    >
                                      {savingStopId === stop.id ? "Saving..." : "Save Booking"}
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Day-by-Day Breakdown Inside Stop */}
                              <div className="space-y-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                                  Daily Execution ({stopDays.length} days)
                                </p>
                                <div className="space-y-2">
                                  {stopDays.map((day) => (
                                    <div
                                      key={day.id}
                                      className="rounded-xl border border-stone-200 bg-white p-3.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                          <span className="font-mono text-[11px] font-semibold text-stone-500">
                                            Day {day.dayNumber} · {day.dayOfWeek},{" "}
                                            {formatHumanDate(day.date)}
                                          </span>
                                          <h4 className="text-xs font-semibold text-stone-900">
                                            {day.title}
                                          </h4>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          {day.holidayOrClosure ? (
                                            <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                                              {day.holidayOrClosure}
                                            </span>
                                          ) : null}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setAddingDayId(addingDayId === day.id ? null : day.id)
                                            }
                                            className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-0.5 text-[11px] text-stone-600 hover:bg-stone-50"
                                          >
                                            <Plus className="h-3 w-3" /> Activity
                                          </button>
                                        </div>
                                      </div>

                                      {addingDayId === day.id ? (
                                        <div className="mt-2 flex flex-wrap gap-2 rounded-lg border border-stone-200 bg-stone-50 p-2">
                                          <input
                                            value={newActTitle}
                                            onChange={(e) => setNewActTitle(e.target.value)}
                                            placeholder="Activity title..."
                                            className="min-w-48 flex-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-xs"
                                          />
                                          <select
                                            value={newActCategory}
                                            onChange={(e) => setNewActCategory(e.target.value)}
                                            className="rounded-md border border-stone-200 bg-white px-2 py-1 text-xs"
                                          >
                                            <option value="SIGHT">SIGHT</option>
                                            <option value="HIKE">HIKE</option>
                                            <option value="PARTY">PARTY</option>
                                            <option value="TRANSIT">TRANSIT</option>
                                            <option value="ADMIN">ADMIN</option>
                                            <option value="RECOVERY">RECOVERY</option>
                                            <option value="DIVE">DIVE</option>
                                          </select>
                                          <button
                                            type="button"
                                            onClick={() => addActivity(day.id)}
                                            className="rounded-md bg-stone-900 px-2.5 py-1 text-xs font-medium text-white"
                                          >
                                            Add
                                          </button>
                                        </div>
                                      ) : null}

                                      <ul className="mt-2 space-y-2">
                                        {day.activities.map((act) => {
                                          const actMedia = getActivityMedia({
                                            title: act.title,
                                            category: act.category,
                                            countryCode: day.countryCode,
                                            stopSlug: stop.slug,
                                          });
                                          return (
                                            <li
                                              key={act.id}
                                              className="flex items-start justify-between gap-3 rounded-xl border border-stone-200/80 bg-stone-50/70 p-2.5 text-xs"
                                            >
                                              <div className="flex items-start gap-2.5">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    toggleActivity(act.id, act.isCompleted)
                                                  }
                                                  className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                                    act.isCompleted
                                                      ? "border-emerald-600 bg-emerald-600 text-white"
                                                      : "border-stone-300 bg-white"
                                                  }`}
                                                >
                                                  {act.isCompleted ? (
                                                    <Check className="h-3 w-3" />
                                                  ) : null}
                                                </button>
                                                <Image
                                                  src={withBasePath(actMedia.image)}
                                                  alt={actMedia.alt}
                                                  width={160}
                                                  height={112}
                                                  className="h-14 w-20 shrink-0 rounded-lg border border-stone-200 object-cover"
                                                />
                                                <div>
                                                  <div className="flex flex-wrap items-center gap-1.5">
                                                    <span
                                                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${actMedia.meta.badgeClass}`}
                                                    >
                                                      <ActivityCategoryIcon category={act.category} />
                                                      {actMedia.meta.label}
                                                    </span>
                                                    {act.timeSlot ? (
                                                      <span className="font-mono text-[10px] font-semibold text-stone-500">
                                                        {act.timeSlot}
                                                      </span>
                                                    ) : null}
                                                    <VerificationBadge
                                                      status={act.verificationStatus}
                                                    />
                                                  </div>
                                                  <p
                                                    className={`mt-1 ${
                                                      act.isCompleted
                                                        ? "font-medium text-stone-400 line-through"
                                                        : "font-medium text-stone-900"
                                                    }`}
                                                  >
                                                    {act.title}
                                                  </p>
                                                  {act.operationalWarning ? (
                                                    <p className="mt-0.5 text-[11px] text-amber-800">
                                                      Note: {act.operationalWarning}
                                                    </p>
                                                  ) : null}
                                                </div>
                                              </div>
                                              <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-stone-600">
                                                {act.localCostAmount && act.localCurrency
                                                  ? formatLocalCurrency(
                                                      act.localCostAmount,
                                                      act.localCurrency,
                                                    )
                                                  : act.eurCost
                                                    ? formatEur(act.eurCost)
                                                    : null}
                                                {act.bookingUrl ? (
                                                  <a
                                                    href={act.bookingUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-stone-400 hover:text-stone-900"
                                                  >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                  </a>
                                                ) : null}
                                              </div>
                                            </li>
                                          );
                                        })}
                                      </ul>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </Card>

                        {/* Transit Connector Pill Between Stops */}
                        {media.transitToNext && idx < stageStops.length - 1 ? (
                          <div className="my-2 ml-3 flex items-center gap-2 text-[11px] text-stone-500">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 shadow-[0_1px_1px_rgba(0,0,0,0.03)]">
                              {media.transitToNext.includes("Flight") ||
                              media.transitToNext.includes("AirAsia") ||
                              media.transitToNext.includes("Firefly") ||
                              media.transitToNext.includes("Scoot") ? (
                                <Plane className="h-3 w-3 text-sky-600" />
                              ) : (
                                <ArrowRight className="h-3 w-3 text-stone-500" />
                              )}
                              <span>{media.transitToNext}</span>
                            </span>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}

      {/* VIEW 2: 80-DAY STORYLINE */}
      {viewMode === "days" ? (
        <div className="space-y-3">
          {filteredDays.map((day) => {
            const theme = getCountryTheme(day.countryCode);
            const media = getStopMedia(day.stop.slug, day.countryCode);

            return (
              <Card
                key={day.id}
                style={{ borderLeftColor: theme.borderHex }}
                className="overflow-hidden border-l-4 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <Image
                      src={withBasePath(media.image)}
                      alt={media.alt}
                      width={160}
                      height={112}
                      className="hidden h-14 w-20 shrink-0 rounded-lg border border-stone-200 object-cover sm:block"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-stone-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                          Day {day.dayNumber}
                        </span>
                        <span className="font-mono text-xs font-medium text-stone-700">
                          {day.dayOfWeek}, {formatHumanDate(day.date)}
                        </span>
                        <CountryBadge countryCode={day.countryCode} />
                        <span className="text-xs text-stone-400">· {day.stop.title}</span>
                      </div>
                      <h3 className="mt-1 font-serif text-base font-medium text-stone-900">
                        {day.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-600">{day.summary}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {day.isTransitDay ? <StatusPill value="TARGETED" label="Transit" /> : null}
                    {day.isBufferDay ? <StatusPill value="MITIGATED" label="Buffer" /> : null}
                    {day.holidayOrClosure ? (
                      <StatusPill value="CRITICAL" label={day.holidayOrClosure} />
                    ) : null}
                  </div>
                </div>

                {day.activities.length > 0 ? (
                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-stone-100 pt-3 sm:grid-cols-2">
                    {day.activities.map((act) => {
                      const actMedia = getActivityMedia({
                        title: act.title,
                        category: act.category,
                        countryCode: day.countryCode,
                        stopSlug: day.stop.slug,
                      });
                      return (
                        <div
                          key={act.id}
                          className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2"
                        >
                          <Image
                            src={withBasePath(actMedia.image)}
                            alt={actMedia.alt}
                            width={128}
                            height={96}
                            className="h-12 w-16 shrink-0 rounded-lg border border-stone-200 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${actMedia.meta.badgeClass}`}
                              >
                                <ActivityCategoryIcon category={act.category} />
                                {actMedia.meta.label}
                              </span>
                              {act.timeSlot ? (
                                <span className="font-mono text-[10px] text-stone-500">
                                  {act.timeSlot}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs font-medium text-stone-900">
                              {act.title}
                            </p>
                          </div>
                          {act.localCostAmount && act.localCurrency ? (
                            <span className="shrink-0 font-mono text-[10px] font-semibold text-stone-600">
                              {formatLocalCurrency(act.localCostAmount, act.localCurrency)}
                            </span>
                          ) : act.eurCost ? (
                            <span className="shrink-0 font-mono text-[10px] font-semibold text-stone-600">
                              {formatEur(act.eurCost)}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* VIEW 3: 77N VS 73N COMPARISON */}
      {viewMode === "compare" ? (
        <Card className="overflow-hidden">
          <div className="border-b border-stone-200 bg-stone-50 px-5 py-4">
            <h2 className="font-serif text-lg font-medium text-stone-900">
              77-Night Master Plan (C1 60-Day e-Visa) vs. 73-Night Zero-Extension Plan B (30-Day e-VOA)
            </h2>
            <p className="mt-0.5 text-xs text-stone-600">
              Stages 1–3 (Thailand, Malaysia, Singapore: Jul 6 – Aug 20) are 100% identical. Only 4 Indonesian nights differ.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50/70 text-[11px] uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Dimension</th>
                  <th className="px-4 py-3">77-Night Master Plan (Active Default)</th>
                  <th className="px-4 py-3">73-Night Plan B (Under-€5,000)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Return Flight &amp; Door-to-Door</td>
                  <td className="px-4 py-3 font-mono">Tue Sep 21 DPS → Wed Sep 22 NL (80 days)</td>
                  <td className="px-4 py-3 font-mono">Fri Sep 17 DPS → Sat Sep 18 NL (76 days)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Indonesia Visa &amp; Margin</td>
                  <td className="px-4 py-3">C1 60d e-Visa (IDR 1.0M–1.5M) · 33/60d (+27d margin)</td>
                  <td className="px-4 py-3">B1 30d e-VOA (IDR 500k) · 29/30d (+1d margin)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Banyuwangi (Ijen)</td>
                  <td className="px-4 py-3">2 nights (Aug 24–26, afternoon sleep recovery)</td>
                  <td className="px-4 py-3">1 night (Aug 24–25, cross to Canggu Wed afternoon)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Canggu &amp; Uluwatu</td>
                  <td className="px-4 py-3">6 nights (Aug 26 – Sep 1)</td>
                  <td className="px-4 py-3">5 nights (Aug 25 – Aug 30)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Post-Rinjani &amp; Komodo Sailing</td>
                  <td className="px-4 py-3">2n Kuta Lombok (Pipes) + Tue Sep 14 Wanua sailing</td>
                  <td className="px-4 py-3">1n Senggigi/North Lombok (-€23 pickup) + Sat Sep 11 Wanua</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Labuan Bajo Buffer</td>
                  <td className="px-4 py-3">2 nights (Sep 17–19)</td>
                  <td className="px-4 py-3">1 night (Tue Sep 14) → fly LBJ→DPS Wed Sep 15</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-stone-900">Base Budget (Carry-On)</td>
                  <td className="px-4 py-3 font-mono font-semibold">{formatEur(4933.05)} (+€400 reserve = €5,333.05)</td>
                  <td className="px-4 py-3 font-mono font-semibold text-emerald-700">{formatEur(4781.26)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
