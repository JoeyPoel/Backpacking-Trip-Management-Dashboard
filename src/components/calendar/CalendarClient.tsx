"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CalendarPlus,
  Download,
  ExternalLink,
  List,
  Calendar as CalendarIcon,
  X,
} from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import { formatHumanDate, getCountryTheme } from "@/lib/destination-media";
import { getActivityMedia } from "@/lib/activity-media";
import { buildGoogleCalendarUrl } from "@/lib/google-calendar";
import type { CalendarEventCategory, CalendarEventItem } from "@/lib/ics";

const CATEGORY_STYLE: Record<CalendarEventCategory, string> = {
  FLIGHT: "border-sky-200 bg-sky-50 text-sky-800",
  TRANSIT: "border-blue-200 bg-blue-50 text-blue-800",
  STAY: "border-stone-200 bg-stone-100 text-stone-800",
  ACTIVITY: "border-emerald-200 bg-emerald-50 text-emerald-800",
  DEADLINE: "border-amber-200 bg-amber-50 text-amber-900",
  WARNING: "border-rose-200 bg-rose-50 text-rose-800",
};

const SEA_QUICK_MONTHS = [
  { id: "2026-12", label: "Dec 2026", heading: "December 2026" },
  { id: "2027-01", label: "Jan 2027", heading: "January 2027" },
  { id: "2027-02", label: "Feb 2027", heading: "February 2027" },
  { id: "2027-03", label: "Mar 2027", heading: "March 2027" },
  { id: "2027-04", label: "Apr 2027", heading: "April 2027" },
  { id: "2027-05", label: "May 2027", heading: "May 2027" },
  { id: "2027-06", label: "Jun 2027", heading: "June 2027" },
  { id: "2027-07", label: "Jul 2027 (Trip)", heading: "July 2027 · South Thailand, SG & Java" },
  { id: "2027-08", label: "Aug 2027 (Trip)", heading: "August 2027 · Bali, Gilis, Lombok & Komodo" },
  { id: "2027-09", label: "Sep 2027 (Trip)", heading: "September 2027 · Cambodia, Vietnam & Laos" },
  { id: "2027-10", label: "Oct 2027 (Trip)", heading: "October 2027 · North Thailand & Bangkok Finale" },
];

function buildQuickMonths(
  tripSlug: string,
  outboundDate: string,
  returnDepartDate: string,
  events: CalendarEventItem[],
): Array<{ id: string; label: string; heading: string }> {
  if (tripSlug === "sea-2027-solo") {
    return SEA_QUICK_MONTHS;
  }

  const ymSet = new Set<string>();
  ymSet.add(outboundDate.slice(0, 7));
  ymSet.add(returnDepartDate.slice(0, 7));
  for (const ev of events) {
    if (ev.startDate.length >= 7) {
      ymSet.add(ev.startDate.slice(0, 7));
    }
  }

  return Array.from(ymSet)
    .sort()
    .map((ym) => {
      const [yStr, mStr] = ym.split("-");
      const dt = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 1));
      const short = dt.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
      const full = dt.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      return { id: ym, label: short, heading: full };
    });
}

function getDaysInMonthGrid(yearMonth: string): Array<{ iso: string; dayNum: number } | null> {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const mondayOffset = (firstDay.getUTCDay() + 6) % 7;

  const cells: Array<{ iso: string; dayNum: number } | null> = [];
  for (let i = 0; i < mondayOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = `${yearMonth}-${String(d).padStart(2, "0")}`;
    cells.push({ iso, dayNum: d });
  }
  return cells;
}

/**
 * Interactive Calendar & Google Calendar Export (`/calendar`) featuring dynamic tour months,
 * country color dots, photographic event drawer, and RFC 5545 .ics export modal.
 */
export function CalendarClient({
  trip,
  stages,
  events,
}: {
  trip: {
    slug: string;
    title: string;
    outboundDate: string;
    returnDepartDate: string;
  };
  stages: Array<{ countryCode: string; name: string; nights: number }>;
  events: CalendarEventItem[];
}) {
  const quickMonths = buildQuickMonths(
    trip.slug,
    trip.outboundDate,
    trip.returnDepartDate,
    events,
  );
  const defaultMonth =
    trip.slug === "sea-2027-solo" ? "2027-07" : (trip.outboundDate.slice(0, 7) || quickMonths[0]?.id || "2027-07");

  const [activeMonth, setActiveMonth] = useState(defaultMonth);
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCountry, setExportCountry] = useState(stages[0]?.countryCode ?? "");

  // Default to readable Agenda view on phones while keeping Month grid on desktop
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setViewMode("agenda");
    }
  }, []);

  const filteredEvents = events.filter((ev) => {
    if (categoryFilter !== "ALL" && ev.category !== categoryFilter) return false;
    return true;
  });

  const monthCells = getDaysInMonthGrid(activeMonth);
  const monthAgenda = filteredEvents.filter((ev) => ev.startDate.startsWith(activeMonth));
  const activeMonthMeta = quickMonths.find((m) => m.id === activeMonth);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${trip.title} — Calendar & .ics Export`}
        subtitle="Pre-trip booking deadlines + full ground itinerary with IANA local timezones and RFC 5545 .ics export."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-stone-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  viewMode === "month" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                <CalendarIcon className="h-3.5 w-3.5" /> Month
              </button>
              <button
                type="button"
                onClick={() => setViewMode("agenda")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                  viewMode === "agenda" ? "bg-stone-900 text-white" : "text-stone-600"
                }`}
              >
                <List className="h-3.5 w-3.5" /> Agenda
              </button>
            </div>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export .ics
            </button>
          </div>
        }
      />

      {/* Month Jump & Category Filters */}
      <div className="space-y-3">
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
          {quickMonths.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMonth(m.id)}
              className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold ${
                activeMonth === m.id
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {(["ALL", "FLIGHT", "TRANSIT", "STAY", "ACTIVITY", "DEADLINE", "WARNING"] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] shrink-0 rounded-lg border px-3 py-1 text-xs font-semibold ${
                    categoryFilter === cat
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-300 bg-white text-stone-700"
                  }`}
                >
                  {cat}
                </button>
              ),
            )}
          </div>
          <h2 className="font-serif text-base font-semibold text-stone-950">
            {activeMonthMeta?.heading ?? activeMonth}
          </h2>
        </div>
      </div>

      {/* MONTH GRID VIEW (horizontally scrollable on narrow screens so 7 columns stay readable) */}
      {viewMode === "month" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 border-b border-stone-300 bg-stone-200/80 text-center font-mono text-xs font-semibold text-stone-950">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-stone-200">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="min-h-24 bg-stone-50/40 p-1.5" />;
              }
              const dayEvents = filteredEvents.filter((ev) => {
                if (ev.category === "STAY") {
                  return cell.iso >= ev.startDate && cell.iso < ev.endDate;
                }
                return ev.startDate === cell.iso;
              });

              return (
                <div key={cell.iso} className="min-h-24 bg-white p-1.5">
                  <div className="font-mono text-xs font-semibold text-stone-600">
                    {cell.dayNum}
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 4).map((ev) => {
                      const dotHex = ev.countryCode
                        ? getCountryTheme(ev.countryCode).dotHex
                        : "#A8A29E";
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className={`flex w-full items-center gap-1 truncate rounded border px-1.5 py-0.5 text-left text-xs font-medium ${
                            CATEGORY_STYLE[ev.category]
                          }`}
                          title={ev.title}
                        >
                          <span
                            style={{ backgroundColor: dotHex }}
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                          />
                          <span className="truncate">
                            {ev.startTime ? `${ev.startTime} ` : ""}
                            {ev.title}
                          </span>
                        </button>
                      );
                    })}
                    {dayEvents.length > 4 ? (
                      <button
                        type="button"
                        onClick={() => setViewMode("agenda")}
                        className="text-xs font-medium text-stone-600 hover:text-stone-900"
                      >
                        +{dayEvents.length - 4} more
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          {monthAgenda.length === 0 ? (
            <Card className="p-6 text-center text-xs text-stone-600">
              No matching events in {activeMonth}. Switch months or category filters above.
            </Card>
          ) : (
            monthAgenda.map((ev) => {
              const evMedia = getActivityMedia({
                title: ev.title,
                category: ev.category === "FLIGHT" || ev.category === "TRANSIT" ? "TRANSIT" : "SIGHT",
                countryCode: ev.countryCode,
              });
              return (
                <Card key={ev.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Image
                      src={withBasePath(evMedia.image)}
                      alt={ev.title}
                      width={112}
                      height={80}
                      className="hidden h-10 w-14 shrink-0 rounded-lg border border-stone-200 object-cover sm:block"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-stone-800">
                          {formatHumanDate(ev.startDate)}
                          {ev.startTime ? ` · ${ev.startTime}` : ""}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-xs font-medium ${
                            CATEGORY_STYLE[ev.category]
                          }`}
                        >
                          {ev.category}
                        </span>
                        {ev.countryCode ? <CountryBadge countryCode={ev.countryCode} /> : null}
                        <span className="font-mono text-xs text-stone-400">{ev.timezone}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-stone-900">{ev.title}</p>
                      {ev.warnings.length > 0 ? (
                        <p className="mt-0.5 truncate text-xs text-amber-800">{ev.warnings[0]}</p>
                      ) : null}
                    </div>
                  </button>
                  <a
                    href={buildGoogleCalendarUrl(ev)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Add to Google Calendar
                  </a>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Photographic Event Detail Slide-Over Drawer */}
      {selectedEvent ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-stone-950/40"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col justify-between bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto">
              <div className="relative h-32 w-full bg-stone-900">
                <Image
                  src={withBasePath(
                    getActivityMedia({
                      title: selectedEvent.title,
                      category:
                        selectedEvent.category === "FLIGHT" || selectedEvent.category === "TRANSIT"
                          ? "TRANSIT"
                          : "SIGHT",
                      countryCode: selectedEvent.countryCode,
                    }).image,
                  )}
                  alt={selectedEvent.title}
                  width={640}
                  height={256}
                  className="h-full w-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/35 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="absolute right-3 top-3 rounded-lg bg-stone-950/60 p-1.5 text-white hover:bg-stone-950"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute inset-x-4 bottom-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${
                        CATEGORY_STYLE[selectedEvent.category]
                      }`}
                    >
                      {selectedEvent.category}
                    </span>
                    {selectedEvent.countryCode ? (
                      <CountryBadge countryCode={selectedEvent.countryCode} />
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <h3 className="font-serif text-lg font-medium text-stone-900">
                    {selectedEvent.title}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-stone-600">
                    {formatHumanDate(selectedEvent.startDate)}
                    {selectedEvent.endDate !== selectedEvent.startDate
                      ? ` → ${formatHumanDate(selectedEvent.endDate)}`
                      : ""}
                    {selectedEvent.startTime ? ` · ${selectedEvent.startTime}` : ""} (
                    {selectedEvent.timezone})
                  </p>
                </div>

                {selectedEvent.location ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Location / Hub
                    </p>
                    <p className="mt-0.5 text-xs text-stone-800">{selectedEvent.location}</p>
                  </div>
                ) : null}

                {selectedEvent.pnrCode ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Confirmation / PNR
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-700">
                      {selectedEvent.pnrCode}
                    </p>
                  </div>
                ) : null}

                {selectedEvent.description ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                      Details
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-stone-700">
                      {selectedEvent.description}
                    </p>
                  </div>
                ) : null}

                {selectedEvent.warnings.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                      Operational Warnings
                    </p>
                    {selectedEvent.warnings.map((w) => (
                      <div
                        key={w}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
                      >
                        {w}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-2 border-t border-stone-200 p-4">
              <a
                href={buildGoogleCalendarUrl(selectedEvent)}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-stone-800"
              >
                <CalendarPlus className="h-4 w-4" />
                Add to Google Calendar
              </a>
              {selectedEvent.bookingUrl ? (
                <a
                  href={selectedEvent.bookingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Booking / Verification URL
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* .ics Export Modal */}
      {exportOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4"
          onClick={() => setExportOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif text-base font-medium text-stone-900">
                Download RFC 5545 .ics for Google Calendar
              </h3>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                className="rounded-md p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-stone-600">
              Import directly via Google Calendar → Settings → Import &amp; export. All events
              preserve local IANA timezones, PNR codes, booking URLs, and ground warnings.
            </p>
            <div className="mt-4 space-y-2">
              <a
                href={withBasePath("/api/calendar/ics?scope=full")}
                className="flex items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-stone-900 hover:bg-stone-50"
              >
                <span>(a) Full {trip.title} Itinerary + Deadlines</span>
                <Download className="h-4 w-4 text-stone-600" />
              </a>
              <a
                href={withBasePath("/api/calendar/ics?scope=deadlines")}
                className="flex items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-stone-900 hover:bg-stone-50"
              >
                <span>(b) Pre-Trip Booking Deadlines &amp; T-72h Visa Reminders</span>
                <Download className="h-4 w-4 text-stone-600" />
              </a>
              <a
                href={withBasePath("/api/calendar/ics?scope=transit")}
                className="flex items-center justify-between rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-stone-900 hover:bg-stone-50"
              >
                <span>(c) Flights &amp; Transit Only</span>
                <Download className="h-4 w-4 text-stone-600" />
              </a>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-stone-900">(d) Stage:</span>
                  <select
                    value={exportCountry}
                    onChange={(e) => setExportCountry(e.target.value)}
                    className="rounded-md border border-stone-200 px-2 py-1 text-xs"
                  >
                    {Array.from(
                      stages
                        .reduce((map, st) => {
                          const existing = map.get(st.countryCode);
                          if (existing) {
                            existing.nights += st.nights;
                          } else {
                            map.set(st.countryCode, {
                              countryCode: st.countryCode,
                              name: st.name.replace(/\s*\(Entry\s+\d+[^)]*\)/i, ""),
                              nights: st.nights,
                            });
                          }
                          return map;
                        }, new Map<string, { countryCode: string; name: string; nights: number }>())
                        .values(),
                    ).map((st) => (
                      <option key={st.countryCode} value={st.countryCode}>
                        {st.name} ({st.nights}n)
                      </option>
                    ))}
                  </select>
                </div>
                <a
                  href={withBasePath(`/api/calendar/ics?scope=stage&country=${exportCountry}`)}
                  className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-medium text-white"
                >
                  <Download className="h-3.5 w-3.5" /> .ics
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
