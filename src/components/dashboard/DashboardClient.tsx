"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  Pin,
  ShieldCheck,
} from "lucide-react";
import { JourneyTimelineRibbon } from "@/components/ui/JourneyTimelineRibbon";
import {
  Card,
  CountryBadge,
  StatusPill,
  VerificationBadge,
} from "@/components/ui/Primitives";
import {
  formatFullDate,
  formatHumanRange,
  getCountryTheme,
  getStopMedia,
} from "@/lib/destination-media";
import { apiRequest } from "@/lib/api-client";
import { withBasePath } from "@/lib/base-path";
import { formatEur } from "@/lib/fx";
import { parseStringArray } from "@/lib/utils";
import type { getDashboardData } from "@/server/services/dashboard";

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

function daysBetween(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * Calm, high-contrast Command Center (`/`) featuring progressive disclosure so the primary view
 * highlights key KPIs, the route arc, top 3 deadlines/risks, and next stop without visual clutter.
 */
export function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [roadSimDay, setRoadSimDay] = useState<number | null>(null);
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [updatingTodoId, setUpdatingTodoId] = useState<string | null>(null);

  const [referenceToday, setReferenceToday] = useState("2026-12-29");
  useEffect(() => {
    setReferenceToday(new Date().toISOString().slice(0, 10));
  }, []);
  const outboundDate = data.activePlan?.outboundDate ?? data.stages[0]?.entryDate ?? "2027-07-05";
  const returnDate =
    data.activePlan?.returnDepartDate ?? data.stages[data.stages.length - 1]?.exitDate ?? outboundDate;
  const daysUntilDeparture = daysBetween(referenceToday, outboundDate);
  const isSea = data.activeTrip.slug === "sea-2027-solo";

  const visibleDays = data.days;
  const maxDayNumber = visibleDays[visibleDays.length - 1]?.dayNumber ?? 1;

  const activeDay =
    roadSimDay !== null
      ? (visibleDays.find((d) => d.dayNumber === roadSimDay) ?? visibleDays[0])
      : isSea
        ? (visibleDays.find((d) => d.dayNumber === 2) ?? visibleDays[0])
        : visibleDays[0];

  const focusStop = activeDay
    ? (data.stops.find((s) => s.id === activeDay.stopId) ?? data.stops[0])
    : (data.stops[1] ?? data.stops[0]);

  const focusMedia = focusStop
    ? getStopMedia(focusStop.slug, focusStop.stage.countryCode, focusStop.imageUrl)
    : {
        image: data.activeTrip.coverImage || "/images/destinations/komodo-rinjani.webp",
        alt: data.activeTrip.title,
        tagline: data.activeTrip.subtitle,
      };

  const focusWarnings = focusStop ? parseStringArray(focusStop.operationalWarningsJson) : [];

  const { urgentTodos, priorityRisks, pinnedNotes, todoStats } = data;

  async function toggleTodoDone(todoId: string, currentStatus: string): Promise<void> {
    setUpdatingTodoId(todoId);
    try {
      const nextStatus = currentStatus === "DONE" ? "TODO" : "DONE";
      const result = await apiRequest(`/api/todos/${todoId}`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      if (result.ok) {
        router.refresh();
      }
    } finally {
      setUpdatingTodoId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Photographic Hero Banner — Scrubber collapses in Pre-Trip mode */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-300 bg-stone-950 text-white shadow-sm">
        <Image
          src={withBasePath(focusMedia.image)}
          alt={focusMedia.alt}
          width={1280}
          height={720}
          priority
          className="h-64 w-full object-cover opacity-70 transition-all duration-500 sm:h-72"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/95 via-stone-950/60 to-stone-950/25" />

        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-950/75 px-3 py-1 font-mono text-xs font-medium text-white backdrop-blur-md">
                <Compass className="h-4 w-4 text-amber-300" />
                {roadSimDay !== null
                  ? `Day ${activeDay?.dayNumber} of ${maxDayNumber}`
                  : daysUntilDeparture >= 0
                    ? `T-${daysUntilDeparture} days`
                    : formatHumanRange(outboundDate, returnDate)}
              </span>
              {focusStop ? (
                <CountryBadge
                  countryCode={focusStop.stage.countryCode}
                  countryName={focusStop.stage.name}
                  showName
                />
              ) : null}
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-stone-950/80 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setRoadSimDay(null)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  roadSimDay === null
                    ? "bg-white text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setRoadSimDay(roadSimDay ?? 2)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  roadSimDay !== null
                    ? "bg-white text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                Road Scrubber
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {activeDay && roadSimDay !== null
                    ? `${activeDay.dayOfWeek}, ${formatFullDate(activeDay.date)} · ${focusStop?.location ?? ""}`
                    : formatHumanRange(outboundDate, data.activePlan?.returnLandNlDate ?? returnDate)}
                </p>
                <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                  {roadSimDay !== null
                    ? (activeDay?.title ?? data.activeTrip.title)
                    : data.activeTrip.title}
                </h1>
                <p className="mt-1 line-clamp-1 max-w-2xl text-sm text-stone-100">
                  {roadSimDay !== null
                    ? activeDay?.summary
                    : `${data.activePlan?.totalNights ?? data.stages.reduce((acc, s) => acc + s.nights, 0)} nights · ${data.stages.length} stages across ${new Set(data.stages.map((s) => s.countryCode)).size} countries`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <Link
                  href="/today"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-stone-950 shadow-sm hover:bg-amber-300"
                >
                  <Navigation className="h-4 w-4" />
                  On-the-Road Mode
                </Link>
                <Link
                  href={focusStop ? `/itinerary?stop=${focusStop.slug}` : "/itinerary"}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-stone-950 shadow-sm hover:bg-stone-100"
                >
                  Open Itinerary <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {roadSimDay !== null ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/25 bg-stone-950/80 px-4 py-2 backdrop-blur-md">
                <span className="font-mono text-xs font-medium text-stone-200">Day:</span>
                <input
                  type="range"
                  min={1}
                  max={maxDayNumber}
                  value={roadSimDay}
                  onChange={(e) => setRoadSimDay(Number(e.target.value))}
                  className="h-1.5 min-w-36 flex-1 cursor-pointer accent-amber-400"
                  aria-label="Scrub trip day"
                />
                <select
                  value={roadSimDay}
                  onChange={(e) => setRoadSimDay(Number(e.target.value))}
                  className="rounded-lg border border-white/25 bg-stone-900 px-3 py-1 font-mono text-xs text-white focus:outline-none"
                  aria-label="Select trip day"
                >
                  {visibleDays.map((d) => (
                    <option key={d.id} value={d.dayNumber}>
                      D{d.dayNumber} · {d.date} ({d.countryCode})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 4 Primary KPI Cards — Distinct Bold Left Accents */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/budget" className="group">
          <Card className="h-full border-l-4 border-l-amber-600 p-5 transition-all group-hover:border-stone-400">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Budget &amp; Cash Needed
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
              {formatEur(data.budgetSummary.cashNeededScenarioEur)}
            </p>
            <p className="mt-1 text-xs font-medium text-stone-700">
              Total {formatEur(data.budgetSummary.scenarioTotalEur)} · Paid{" "}
              <span className="font-semibold text-emerald-800">
                {formatEur(data.budgetSummary.actualSpentEur)}
              </span>
            </p>
          </Card>
        </Link>

        <Link href="/risks" className="group">
          <Card className="h-full border-l-4 border-l-emerald-700 p-5 transition-all group-hover:border-stone-400">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Visa Guardrail
              </p>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5" /> Clear
              </span>
            </div>
            <p className="mt-1.5 font-serif text-lg font-semibold text-stone-950">
              {isSea
                ? `${data.activePlan?.totalNights ?? 100}n · e-VOA + ext`
                : (data.activePlan?.indonesiaVisaType ?? "Verified")}
            </p>
            <p className="mt-1 text-xs font-medium text-stone-700">
              {isSea ? "Only bottleneck: Indonesia" : `${data.stages.length} stages compliant`}
            </p>
          </Card>
        </Link>

        <Link href="/todos" className="group">
          <Card className="h-full border-l-4 border-l-sky-700 p-5 transition-all group-hover:border-stone-400">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Pre-Trip Tasks
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
              {todoStats.done} / {todoStats.total}
            </p>
            <p className="mt-1 text-xs font-medium text-stone-700">
              {todoStats.criticalRemaining} critical remaining
            </p>
          </Card>
        </Link>

        <Link href="/gear" className="group">
          <Card className="h-full border-l-4 border-l-indigo-600 p-5 transition-all group-hover:border-stone-400">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              One-Bag Gear
            </p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
              {data.gearSummary.inBagWeightKg.toFixed(2)} kg
            </p>
            <p className="mt-1 text-xs font-medium text-stone-700">
              {data.gearSummary.inBagVolumeLiters.toFixed(1)}/40 L ·{" "}
              {data.gearSummary.packedCount}/{data.gearSummary.totalCount} packed
            </p>
          </Card>
        </Link>
      </div>

      {/* Interactive Journey Timeline Ribbon */}
      <JourneyTimelineRibbon
        tripSlug={data.activeTrip.slug}
        isCore94={data.isCore94}
        stages={data.stages}
        stops={data.stops.map((s) => ({
          slug: s.slug,
          title: s.title,
          startDate: s.startDate,
          nights: s.nights,
          imageUrl: s.imageUrl,
          countryCode: s.stage.countryCode,
        }))}
        days={visibleDays.map((d) => ({
          dayNumber: d.dayNumber,
          date: d.date,
          stopSlug: d.stopSlug,
        }))}
        dateWindowLabel={formatHumanRange(
          outboundDate,
          data.activePlan?.returnLandNlDate ?? returnDate,
        )}
        activeDayNumber={activeDay?.dayNumber}
        onSelectDay={(dayNum) => setRoadSimDay(dayNum)}
      />

      {/* Collapsible Country Visa & Daily Rate Grid */}
      <div>
        <button
          type="button"
          onClick={() => setShowAllCountries((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-900 shadow-sm hover:bg-stone-50"
        >
          {showAllCountries ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
          {showAllCountries
            ? "Hide country visa & daily rates"
            : `Show all ${data.stages.length} country visa & daily rates`}
        </button>

        {showAllCountries ? (
          <section className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {data.stages.map((st) => {
              const theme = getCountryTheme(st.countryCode, st.name);
              const used = st.inclusiveCalendarDays;
              const limit = st.visaLimitDays;
              const margin = limit - used;
              const nights = st.nights;

              return (
                <Link
                  key={st.id}
                  href={`/itinerary?stage=${st.slug}`}
                  className="group overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-stone-500"
                >
                  <div className="relative h-24 w-full overflow-hidden bg-stone-200">
                    <Image
                      src={withBasePath(theme.image)}
                      alt={theme.name}
                      width={640}
                      height={360}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/35 to-transparent" />
                    <div className="absolute inset-x-3 bottom-2 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-serif text-base font-semibold leading-tight text-white">
                          {theme.name}
                        </p>
                        <p className="font-mono text-xs text-stone-200">
                          {nights}n · {formatHumanRange(st.entryDate, st.exitDate)}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                          margin <= 2
                            ? "bg-amber-400 text-stone-950"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {used}/{limit}d
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <span className="truncate font-medium text-stone-700">{st.arrivalCardName}</span>
                    <span className="shrink-0 font-mono font-bold text-stone-950">
                      €{st.dailyLivingRateEur}/n
                    </span>
                  </div>
                </Link>
              );
            })}
          </section>
        ) : null}
      </div>

      {/* Compact 3-Tile Quick Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link href="/map" className="group">
          <Card className="border-l-4 border-l-teal-700 p-4 transition-all group-hover:border-stone-500">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Route Map
              </p>
              <span className="text-xs font-semibold text-teal-800 group-hover:underline">
                Open →
              </span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-stone-950">
              {data.mapSummary.totalPins} pins · {data.mapSummary.detourCount} detours
            </p>
          </Card>
        </Link>

        <Link href="/weather" className="group">
          <Card className="border-l-4 border-l-rose-600 p-4 transition-all group-hover:border-stone-500">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-800">
                Storm Checkpoint
              </p>
              <span className="text-xs font-semibold text-rose-700 group-hover:underline">
                Forecast →
              </span>
            </div>
            <p className="mt-1 truncate text-sm font-bold text-stone-950">
              {data.weatherSummary.checkpoint
                ? `${data.weatherSummary.checkpoint.dateRangeLabel} · Alt: DLI → HAN`
                : `${data.weatherSummary.totalSegments} weather windows`}
            </p>
          </Card>
        </Link>

        <Link href="/wishlist" className="group">
          <Card className="border-l-4 border-l-amber-600 p-4 transition-all group-hover:border-stone-500">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Wishlist (NL)
              </p>
              <span className="text-xs font-semibold text-amber-800 group-hover:underline">
                Open →
              </span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold text-stone-950">
              {data.wishlistSummary.totalItems} items · {data.wishlistSummary.claimedCount} claimed
            </p>
          </Card>
        </Link>
      </div>

      {/* Calm 2-Column Focus Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Top 3 Deadlines + Top 3 Risks */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-sky-700" />
                <h2 className="font-serif text-lg font-semibold text-stone-950">
                  Next 3 Deadlines
                </h2>
              </div>
              <Link
                href="/todos"
                className="text-xs font-semibold text-stone-800 hover:underline"
              >
                All {todoStats.total} →
              </Link>
            </div>

            <div className="mt-1 divide-y divide-stone-200">
              {urgentTodos.map((todo) => (
                <div key={todo.id} className="flex items-start gap-3 py-3">
                  <button
                    type="button"
                    disabled={updatingTodoId === todo.id}
                    onClick={() => toggleTodoDone(todo.id, todo.status)}
                    className="mt-0.5 shrink-0 text-stone-500 hover:text-emerald-700"
                    title="Mark as DONE"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-stone-700">
                        {todo.windowLabel}
                      </span>
                      <StatusPill value={todo.priority} />
                      <VerificationBadge status={todo.verificationStatus} hideWhenVerified />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-stone-950">{todo.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-stone-700">
                      {todo.description}
                    </p>
                  </div>
                  {todo.linkedUrl ? (
                    <a
                      href={todo.linkedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-lg border border-stone-300 p-2 text-stone-700 hover:bg-stone-100"
                      title="Open link"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <h2 className="font-serif text-lg font-semibold text-stone-950">
                  Top 3 Active Risks
                </h2>
              </div>
              <Link
                href="/risks"
                className="text-xs font-semibold text-stone-800 hover:underline"
              >
                All Risks →
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {priorityRisks.map((risk) => (
                <div
                  key={risk.id}
                  className={`rounded-xl border border-stone-300 border-l-4 bg-stone-50 p-3.5 ${
                    risk.severity === "CRITICAL"
                      ? "border-l-rose-600"
                      : risk.severity === "HIGH"
                        ? "border-l-amber-500"
                        : "border-l-stone-500"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-950">{risk.title}</span>
                    <StatusPill value={risk.severity} />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-stone-700">
                    <strong className="text-stone-900">Plan B:</strong> {risk.planBAction}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Clean Next Stop Spotlight + Concise Pinned Notes */}
        <div className="space-y-6 lg:col-span-5">
          {focusStop ? (
            <Card className="overflow-hidden">
              <div className="relative h-36 w-full bg-stone-900">
                <Image
                  src={withBasePath(focusMedia.image)}
                  alt={focusMedia.alt}
                  width={640}
                  height={360}
                  className="h-full w-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/95 via-stone-950/35 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
                      {formatHumanRange(focusStop.startDate, focusStop.endDate)} ·{" "}
                      {focusStop.nights}n
                    </p>
                    <h3 className="font-serif text-xl font-semibold text-white">
                      {focusStop.title}
                    </h3>
                  </div>
                  <CountryBadge countryCode={focusStop.stage.countryCode} />
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
                  <MapPin className="h-4 w-4 text-stone-600" />
                  <span>
                    {focusStop.location} · {focusStop.timezone}
                  </span>
                </div>

                {focusWarnings.length > 0 ? (
                  <div className="space-y-1.5">
                    {focusWarnings.slice(0, 2).map((w) => (
                      <div
                        key={w}
                        className="rounded-lg border border-amber-400 bg-amber-100 px-3 py-2 text-xs font-medium text-amber-950"
                      >
                        {w}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex items-center justify-between border-t border-stone-200 pt-3">
                  <Link
                    href={`/itinerary?stop=${focusStop.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                  >
                    View Full Stop <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/calendar"
                    className="text-xs font-semibold text-stone-700 hover:text-stone-950 hover:underline"
                  >
                    Export .ics
                  </Link>
                </div>
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-stone-800" />
                <h2 className="font-serif text-lg font-semibold text-stone-950">
                  Pinned Notes
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-stone-600">
                {pinnedNotes.length}
              </span>
            </div>
            <div className="mt-3 space-y-2.5">
              {pinnedNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-stone-300 bg-stone-50 p-3.5"
                >
                  <p className="text-sm font-semibold text-stone-950">{note.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-700">
                    {note.content}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
