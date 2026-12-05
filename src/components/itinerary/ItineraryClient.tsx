"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Plus,
} from "lucide-react";
import { Card, PageHeader, StatusPill, VerificationBadge } from "@/components/ui/Primitives";
import { formatEur, formatLocalCurrency } from "@/lib/fx";
import { parseHostelsJson, parseStringArray } from "@/lib/utils";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;
type ViewMode = "stages" | "days" | "compare";

/**
 * Master Itinerary (`/itinerary`) with Stage Overview, 80-Day Timeline, 77n vs 73n comparison,
 * inline hostel booking editor, operational warning chips, and day-activity creation/completion.
 */
export function ItineraryClient({ data }: { data: ItineraryData }) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ViewMode>("stages");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [expandedStopId, setExpandedStopId] = useState<string | null>(data.stops[1]?.id ?? null);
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

  const is73 = data.activePlan?.slug === "alt-73n";

  const filteredStops = data.stops.filter((stop) => {
    if (countryFilter !== "ALL" && stop.stage.countryCode !== countryFilter) return false;
    if (tagFilter !== "ALL") {
      const stopDays = data.days.filter((d) => d.stopId === stop.id);
      const cats = new Set(stopDays.flatMap((d) => d.activities.map((a) => a.category)));
      if (tagFilter === "HIKE" && !cats.has("HIKE")) return false;
      if (tagFilter === "PARTY" && !cats.has("PARTY")) return false;
      if (tagFilter === "SIGHT" && !cats.has("SIGHT")) return false;
      if (tagFilter === "TRANSIT" && !stopDays.some((d) => d.isTransitDay)) return false;
      if (tagFilter === "RECOVERY" && !stopDays.some((d) => d.isBufferDay)) return false;
    }
    return true;
  });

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

  async function saveStopBooking(stopId: string, stop: ItineraryData["stops"][number]): Promise<void> {
    setSavingStopId(stopId);
    const draft = getDraft(stop);
    try {
      const res = await fetch(`/api/stops/${stopId}`, {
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
      if (res.ok) {
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to save stop booking:", error);
    } finally {
      setSavingStopId(null);
    }
  }

  async function toggleActivity(activityId: string, current: boolean): Promise<void> {
    try {
      const res = await fetch(`/api/activities/${activityId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted: !current }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to toggle activity:", error);
    }
  }

  async function addActivity(dayId: string): Promise<void> {
    if (!newActTitle.trim()) return;
    try {
      const res = await fetch("/api/activities", {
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
        title="Master Itinerary"
        subtitle={
          is73
            ? "73-Night Zero-Extension Plan B (Jul 5 – Sep 18, 2027 · 29d Indonesia e-VOA)"
            : "77-Night Master Plan (Jul 5 – Sep 22, 2027 · 80 days door-to-door · C1 60d e-Visa)"
        }
        actions={
          <div className="flex rounded-lg border border-zinc-200 bg-white p-1">
            {(
              [
                { id: "stages", label: "Stage Overview" },
                { id: "days", label: "80-Day Timeline" },
                { id: "compare", label: "77n vs 73n" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  viewMode === tab.id ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Filter Bar */}
      {viewMode !== "compare" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { code: "ALL", label: "All 4 Countries" },
              { code: "TH", label: "Thailand (21n)" },
              { code: "MY", label: "Malaysia (21n)" },
              { code: "SG", label: "Singapore (3n)" },
              { code: "ID", label: is73 ? "Indonesia (28n)" : "Indonesia (32n)" },
            ].map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCountryFilter(c.code)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  countryFilter === c.code
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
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
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  tagFilter === tag.id
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* VIEW 1: STAGE OVERVIEW */}
      {viewMode === "stages" ? (
        <div className="space-y-3">
          {filteredStops.map((stop) => {
            const expanded = expandedStopId === stop.id;
            const warnings = parseStringArray(stop.operationalWarningsJson);
            const hostels = parseHostelsJson(stop.recommendedHostelsJson);
            const stopDays = data.days.filter((d) => d.stopId === stop.id);
            const draft = getDraft(stop);
            const displayNights = is73 ? stop.nights73 : stop.nights;

            return (
              <Card key={stop.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedStopId(expanded ? null : stop.id)}
                  className="flex w-full items-start justify-between gap-4 p-4 text-left hover:bg-zinc-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700">
                        {stop.stage.countryCode}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">
                        {stop.startDate} → {stop.endDate} ({displayNights}n)
                      </span>
                      {stop.isBundledNight ? (
                        <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          Bundled Sleep
                        </span>
                      ) : null}
                      <StatusPill value={stop.bookingStatus} />
                      <VerificationBadge status={stop.verificationStatus} />
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-zinc-900">{stop.title}</h3>
                    <p className="text-xs text-zinc-500">
                      {stop.location} · {stop.priceRangeNote}
                    </p>
                    {warnings.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {warnings.slice(0, 2).map((w) => (
                          <span
                            key={w}
                            className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900"
                          >
                            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-700" />
                            <span className="line-clamp-1">{w}</span>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="shrink-0 pt-1 text-zinc-400">
                    {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </div>
                </button>

                {expanded ? (
                  <div className="space-y-5 border-t border-zinc-200 bg-zinc-50/40 p-4 sm:p-5">
                    {is73 && stop.plan73Note ? (
                      <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                        <strong>73-Night Plan B Adjustment:</strong> {stop.plan73Note}
                      </div>
                    ) : null}

                    {/* All Operational Warnings */}
                    {warnings.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                          Operational Caveats & Ground Rules
                        </p>
                        <ul className="space-y-1">
                          {warnings.map((w) => (
                            <li
                              key={w}
                              className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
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
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                          Recommended Hostels ({stop.timezone})
                        </p>
                        {hostels.length === 0 ? (
                          <p className="text-xs text-zinc-500">Transit / non-hostel leg.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {hostels.map((h) => (
                              <div
                                key={h.name}
                                className="flex items-start justify-between gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 text-xs"
                              >
                                <div>
                                  <p className="font-medium text-zinc-900">{h.name}</p>
                                  {h.note ? <p className="mt-0.5 text-[11px] text-rose-700">{h.note}</p> : null}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] text-zinc-600">{h.priceRange}</span>
                                  {h.url ? (
                                    <a
                                      href={h.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-zinc-400 hover:text-zinc-900"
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
                      <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                          My Booked Accommodation
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] text-zinc-500">Status</label>
                            <select
                              value={draft.bookingStatus}
                              onChange={(e) =>
                                setHostelDrafts((prev) => ({
                                  ...prev,
                                  [stop.id]: { ...draft, bookingStatus: e.target.value },
                                }))
                              }
                              className="mt-0.5 w-full rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
                            >
                              <option value="UNBOOKED">UNBOOKED</option>
                              <option value="TARGETED">TARGETED</option>
                              <option value="BOOKED">BOOKED</option>
                              <option value="COMPLETED">COMPLETED</option>
                              <option value="SKIPPED">SKIPPED</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-zinc-500">Booked Hostel / Property</label>
                            <input
                              value={draft.bookedHostelName}
                              onChange={(e) =>
                                setHostelDrafts((prev) => ({
                                  ...prev,
                                  [stop.id]: { ...draft, bookedHostelName: e.target.value },
                                }))
                              }
                              placeholder="e.g., Stamps Backpackers"
                              className="mt-0.5 w-full rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-zinc-500">Confirmation / PNR</label>
                            <input
                              value={draft.bookedConfirmation}
                              onChange={(e) =>
                                setHostelDrafts((prev) => ({
                                  ...prev,
                                  [stop.id]: { ...draft, bookedConfirmation: e.target.value },
                                }))
                              }
                              placeholder="Booking ref"
                              className="mt-0.5 w-full rounded-md border border-zinc-200 px-2 py-1.5 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-zinc-500">Total Paid (EUR)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={draft.bookedPriceEur}
                              onChange={(e) =>
                                setHostelDrafts((prev) => ({
                                  ...prev,
                                  [stop.id]: { ...draft, bookedPriceEur: e.target.value },
                                }))
                              }
                              placeholder="0.00"
                              className="mt-0.5 w-full rounded-md border border-zinc-200 px-2 py-1.5 font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] text-zinc-500">Personal Road Notes</label>
                          <input
                            value={draft.notes}
                            onChange={(e) =>
                              setHostelDrafts((prev) => ({
                                ...prev,
                                [stop.id]: { ...draft, notes: e.target.value },
                              }))
                            }
                            placeholder="Check-in time, locker, address..."
                            className="mt-0.5 w-full rounded-md border border-zinc-200 px-2 py-1.5 text-xs"
                          />
                        </div>
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            disabled={savingStopId === stop.id}
                            onClick={() => saveStopBooking(stop.id, stop)}
                            className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                          >
                            {savingStopId === stop.id ? "Saving..." : "Save Booking"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Day-by-Day Breakdown Inside Stop */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        Daily Execution ({stopDays.length} days)
                      </p>
                      <div className="space-y-2">
                        {stopDays.map((day) => (
                          <div key={day.id} className="rounded-lg border border-zinc-200 bg-white p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="font-mono text-[11px] font-semibold text-zinc-500">
                                  Day {day.dayNumber} · {day.dayOfWeek} {day.date}
                                </span>
                                <h4 className="text-xs font-semibold text-zinc-900">{day.title}</h4>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {day.holidayOrClosure ? (
                                  <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                                    {day.holidayOrClosure}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => setAddingDayId(addingDayId === day.id ? null : day.id)}
                                  className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-50"
                                >
                                  <Plus className="h-3 w-3" /> Activity
                                </button>
                              </div>
                            </div>

                            {addingDayId === day.id ? (
                              <div className="mt-2 flex flex-wrap gap-2 rounded-md border border-zinc-200 bg-zinc-50 p-2">
                                <input
                                  value={newActTitle}
                                  onChange={(e) => setNewActTitle(e.target.value)}
                                  placeholder="Activity title..."
                                  className="min-w-48 flex-1 rounded border border-zinc-200 bg-white px-2 py-1 text-xs"
                                />
                                <select
                                  value={newActCategory}
                                  onChange={(e) => setNewActCategory(e.target.value)}
                                  className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs"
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
                                  className="rounded bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white"
                                >
                                  Add
                                </button>
                              </div>
                            ) : null}

                            <ul className="mt-2 space-y-1.5">
                              {day.activities.map((act) => (
                                <li
                                  key={act.id}
                                  className="flex items-start justify-between gap-2 rounded border border-zinc-100 bg-zinc-50/70 px-2.5 py-1.5 text-xs"
                                >
                                  <div className="flex items-start gap-2">
                                    <button
                                      type="button"
                                      onClick={() => toggleActivity(act.id, act.isCompleted)}
                                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                        act.isCompleted
                                          ? "border-emerald-600 bg-emerald-600 text-white"
                                          : "border-zinc-300 bg-white"
                                      }`}
                                    >
                                      {act.isCompleted ? <Check className="h-3 w-3" /> : null}
                                    </button>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {act.timeSlot ? (
                                          <span className="font-mono text-[10px] font-semibold text-zinc-500">
                                            {act.timeSlot}
                                          </span>
                                        ) : null}
                                        <span
                                          className={
                                            act.isCompleted
                                              ? "font-medium text-zinc-400 line-through"
                                              : "font-medium text-zinc-900"
                                          }
                                        >
                                          {act.title}
                                        </span>
                                        <VerificationBadge status={act.verificationStatus} />
                                      </div>
                                      {act.operationalWarning ? (
                                        <p className="mt-0.5 text-[11px] text-amber-800">
                                          Note: {act.operationalWarning}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-zinc-600">
                                    {act.localCostAmount && act.localCurrency
                                      ? formatLocalCurrency(act.localCostAmount, act.localCurrency)
                                      : act.eurCost
                                        ? formatEur(act.eurCost)
                                        : null}
                                    {act.bookingUrl ? (
                                      <a
                                        href={act.bookingUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-zinc-400 hover:text-zinc-900"
                                      >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                      </a>
                                    ) : null}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* VIEW 2: 80-DAY TIMELINE */}
      {viewMode === "days" ? (
        <div className="space-y-2.5">
          {filteredDays.map((day) => (
            <Card key={day.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    D{day.dayNumber}
                  </span>
                  <span className="font-mono text-xs font-medium text-zinc-600">
                    {day.dayOfWeek} {day.date}
                  </span>
                  <span className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700">
                    {day.countryCode}
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-900">{day.title}</h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {day.isTransitDay ? <StatusPill value="TARGETED" label="Transit" /> : null}
                  {day.isBufferDay ? <StatusPill value="MITIGATED" label="Buffer" /> : null}
                  {day.holidayOrClosure ? (
                    <StatusPill value="CRITICAL" label={day.holidayOrClosure} />
                  ) : null}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-zinc-600">{day.summary}</p>
            </Card>
          ))}
        </div>
      ) : null}

      {/* VIEW 3: 77N VS 73N COMPARISON */}
      {viewMode === "compare" ? (
        <Card className="overflow-hidden">
          <div className="border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-zinc-900">
              77-Night Master Plan (C1 60-Day e-Visa) vs. 73-Night Zero-Extension Plan B (30-Day e-VOA)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Stages 1–3 (Thailand, Malaysia, Singapore: Jul 6 – Aug 20) are 100% identical. Only 4 Indonesian nights differ.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Dimension</th>
                  <th className="px-4 py-3">77-Night Master Plan (Active Default)</th>
                  <th className="px-4 py-3">73-Night Plan B (Under-€5,000)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Return Flight & Door-to-Door</td>
                  <td className="px-4 py-3 font-mono">Tue Sep 21 DPS → Wed Sep 22 NL (80 days)</td>
                  <td className="px-4 py-3 font-mono">Fri Sep 17 DPS → Sat Sep 18 NL (76 days)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Indonesia Visa & Margin</td>
                  <td className="px-4 py-3">C1 60d e-Visa (IDR 1.0M–1.5M) · 33/60d (+27d margin)</td>
                  <td className="px-4 py-3">B1 30d e-VOA (IDR 500k) · 29/30d (+1d margin)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Banyuwangi (Ijen)</td>
                  <td className="px-4 py-3">2 nights (Aug 24–26, afternoon sleep recovery)</td>
                  <td className="px-4 py-3">1 night (Aug 24–25, cross to Canggu Wed afternoon)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Canggu & Uluwatu</td>
                  <td className="px-4 py-3">6 nights (Aug 26 – Sep 1)</td>
                  <td className="px-4 py-3">5 nights (Aug 25 – Aug 30)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Post-Rinjani & Komodo Sailing</td>
                  <td className="px-4 py-3">2n Kuta Lombok (Pipes) + Tue Sep 14 Wanua sailing</td>
                  <td className="px-4 py-3">1n Senggigi/North Lombok (-€23 pickup) + Sat Sep 11 Wanua</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Labuan Bajo Buffer</td>
                  <td className="px-4 py-3">2 nights (Sep 17–19)</td>
                  <td className="px-4 py-3">1 night (Tue Sep 14) → fly LBJ→DPS Wed Sep 15</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-zinc-900">Base Budget (Carry-On)</td>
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
