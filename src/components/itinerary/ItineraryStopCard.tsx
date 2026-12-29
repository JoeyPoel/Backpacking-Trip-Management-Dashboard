"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Plane,
  Plus,
} from "lucide-react";
import { ActivityCategoryIcon } from "@/components/itinerary/ActivityCategoryIcon";
import { Card, StatusPill, VerificationBadge } from "@/components/ui/Primitives";
import { getActivityMedia } from "@/lib/activity-media";
import { apiRequest } from "@/lib/api-client";
import { withBasePath } from "@/lib/base-path";
import {
  formatHumanDate,
  formatHumanRange,
  getCountryTheme,
  getStopMedia,
} from "@/lib/destination-media";
import { formatEur, formatLocalCurrency } from "@/lib/fx";
import { parseHostelsJson, parseStringArray } from "@/lib/utils";
import type { getItineraryData } from "@/server/services/itinerary";

type ItineraryData = Awaited<ReturnType<typeof getItineraryData>>;
type StopRecord = ItineraryData["stops"][number];
type DayRecord = ItineraryData["days"][number];

/**
 * Expandable stop card rendered on the vertical country chapter rail, containing operational
 * caveats, recommended hostels, inline booking editor, day-by-day activities, and transit connector.
 */
export function ItineraryStopCard({
  stop,
  stageCountryCode,
  stopDays,
  expanded,
  showTransitConnector,
  onToggleExpand,
  onMutated,
}: {
  stop: StopRecord;
  stageCountryCode: string;
  stopDays: DayRecord[];
  expanded: boolean;
  showTransitConnector: boolean;
  onToggleExpand: () => void;
  onMutated: () => void;
}) {
  const theme = getCountryTheme(stageCountryCode);
  const warnings = parseStringArray(stop.operationalWarningsJson);
  const hostels = parseHostelsJson(stop.recommendedHostelsJson);
  const media = getStopMedia(stop.slug, stageCountryCode, stop.imageUrl);

  const [saving, setSaving] = useState(false);
  const [addingDayId, setAddingDayId] = useState<string | null>(null);
  const [newActTitle, setNewActTitle] = useState("");
  const [newActCategory, setNewActCategory] = useState("SIGHT");
  const [draft, setDraft] = useState({
    bookingStatus: stop.bookingStatus,
    bookedHostelName: stop.bookedHostelName ?? "",
    bookedConfirmation: stop.bookedConfirmation ?? "",
    bookedPriceEur: stop.bookedPriceEur != null ? String(stop.bookedPriceEur) : "",
    notes: stop.notes ?? "",
  });

  async function saveStopBooking(): Promise<void> {
    setSaving(true);
    try {
      const result = await apiRequest(`/api/stops/${stop.id}`, {
        method: "PATCH",
        body: {
          bookingStatus: draft.bookingStatus,
          bookedHostelName: draft.bookedHostelName || null,
          bookedConfirmation: draft.bookedConfirmation || null,
          bookedPriceEur: draft.bookedPriceEur ? Number(draft.bookedPriceEur) : null,
          notes: draft.notes || null,
        },
      });
      if (result.ok) onMutated();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActivity(activityId: string, current: boolean): Promise<void> {
    const result = await apiRequest(`/api/activities/${activityId}`, {
      method: "PATCH",
      body: { isCompleted: !current },
    });
    if (result.ok) onMutated();
  }

  async function addActivity(dayId: string): Promise<void> {
    if (!newActTitle.trim()) return;
    const result = await apiRequest("/api/activities", {
      method: "POST",
      body: {
        dayId,
        title: newActTitle.trim(),
        category: newActCategory,
      },
    });
    if (result.ok) {
      setNewActTitle("");
      setAddingDayId(null);
      onMutated();
    }
  }

  return (
    <div className="relative">
      <span
        style={{ backgroundColor: theme.dotHex }}
        className="absolute -left-[15px] top-7 h-3 w-3 rounded-full ring-4 ring-[#F7F6F2] sm:-left-[19px]"
      />

      <Card style={{ borderLeftColor: theme.borderHex }} className="overflow-hidden border-l-4">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex w-full flex-col gap-3.5 p-3.5 text-left hover:bg-stone-50/60 sm:flex-row sm:items-center sm:justify-between sm:p-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 sm:h-20 sm:w-28">
              <Image
                src={withBasePath(media.image)}
                alt={media.alt}
                width={240}
                height={160}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded bg-stone-950/75 px-1.5 py-0.5 font-mono text-xs font-medium text-white">
                {stop.nights}n
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-stone-800">
                  {formatHumanRange(stop.startDate, stop.endDate)}
                </span>
                {stop.isBundledNight ? (
                  <span className="rounded-md bg-sky-700 px-2 py-0.5 text-xs font-semibold text-white">
                    Bundled
                  </span>
                ) : null}
                {stop.isOptional ? (
                  <span className="rounded-md bg-violet-700 px-2 py-0.5 text-xs font-semibold text-white">
                    Optional
                  </span>
                ) : null}
                {stop.bookingStatus !== "UNBOOKED" ? (
                  <StatusPill value={stop.bookingStatus} />
                ) : null}
                <VerificationBadge status={stop.verificationStatus} hideWhenVerified />
                {warnings.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500 bg-amber-300 px-2 py-0.5 text-xs font-semibold text-stone-950">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {warnings.length} {warnings.length === 1 ? "alert" : "alerts"}
                  </span>
                ) : null}
              </div>

              <h3 className="mt-1.5 font-serif text-lg font-semibold text-stone-950">
                {stop.title}
              </h3>
              <p className="line-clamp-1 text-sm text-stone-700">{media.tagline}</p>
              {stop.bookedHostelName ? (
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                  <BedDouble className="h-3.5 w-3.5" /> Booked: {stop.bookedHostelName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 text-stone-400">
            <span className="font-mono text-xs text-stone-600">{stopDays.length}d</span>
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </div>
        </button>

        {expanded ? (
          <div className="space-y-5 border-t border-stone-200 bg-[#FAF9F6] p-4 sm:p-5">
            {stop.isOptional ? (
              <div className="rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs text-violet-900">
                <strong>Optional Overland Flores Loop (+6n / +€300):</strong> Skip to shift
                Cambodia, Vietnam, Laos &amp; North Thailand 6 days earlier or park 6 extra nights
                in VN/LA/TH.
              </div>
            ) : null}

            {warnings.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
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
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Recommended Hostels ({stop.timezone})
                </p>
                {hostels.length === 0 ? (
                  <p className="text-xs text-stone-600">Transit / non-hostel leg.</p>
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
                            <p className="mt-0.5 text-xs text-rose-700">{h.note}</p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-stone-600">{h.priceRange}</span>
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

              <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                  My Booked Accommodation
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-stone-600">Status</label>
                    <select
                      value={draft.bookingStatus}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          bookingStatus: e.target.value as StopRecord["bookingStatus"],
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
                    <label className="block text-xs text-stone-600">Booked Hostel / Property</label>
                    <input
                      value={draft.bookedHostelName}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, bookedHostelName: e.target.value }))
                      }
                      placeholder="e.g., Stamps Backpackers"
                      className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-stone-600">Confirmation / PNR</label>
                    <input
                      value={draft.bookedConfirmation}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, bookedConfirmation: e.target.value }))
                      }
                      placeholder="Booking ref"
                      className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-stone-600">Total Paid (EUR)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={draft.bookedPriceEur}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, bookedPriceEur: e.target.value }))
                      }
                      placeholder="0.00"
                      className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-stone-600">Personal Road Notes</label>
                  <input
                    value={draft.notes}
                    onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Check-in time, locker, address..."
                    className="mt-0.5 w-full rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveStopBooking}
                    className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Booking"}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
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
                        <span className="font-mono text-xs font-semibold text-stone-600">
                          Day {day.dayNumber} · {day.dayOfWeek}, {formatHumanDate(day.date)}
                        </span>
                        <h4 className="text-xs font-semibold text-stone-900">{day.title}</h4>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {day.holidayOrClosure ? (
                          <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                            {day.holidayOrClosure}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setAddingDayId(addingDayId === day.id ? null : day.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-2 py-0.5 text-xs text-stone-600 hover:bg-stone-50"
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
                          className="min-h-[40px] w-full flex-1 rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs sm:min-w-48"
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
                                onClick={() => toggleActivity(act.id, act.isCompleted)}
                                className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  act.isCompleted
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-stone-300 bg-white"
                                }`}
                              >
                                {act.isCompleted ? <Check className="h-3 w-3" /> : null}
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
                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold ${actMedia.meta.badgeClass}`}
                                  >
                                    <ActivityCategoryIcon category={act.category} />
                                    {actMedia.meta.label}
                                  </span>
                                  {act.timeSlot ? (
                                    <span className="font-mono text-xs font-semibold text-stone-600">
                                      {act.timeSlot}
                                    </span>
                                  ) : null}
                                  <VerificationBadge status={act.verificationStatus} />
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
                                  <p className="mt-0.5 text-xs text-amber-800">
                                    Note: {act.operationalWarning}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-stone-600">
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

      {media.transitToNext && showTransitConnector ? (
        <div className="my-2 ml-3 flex items-center gap-2 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 shadow-[0_1px_1px_rgba(0,0,0,0.03)]">
            {media.transitToNext.includes("Flight") ||
            media.transitToNext.includes("AirAsia") ||
            media.transitToNext.includes("Firefly") ||
            media.transitToNext.includes("Scoot") ? (
              <Plane className="h-3 w-3 text-sky-600" />
            ) : (
              <ArrowRight className="h-3 w-3 text-stone-600" />
            )}
            <span>{media.transitToNext}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
