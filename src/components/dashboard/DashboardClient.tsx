"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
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
import { getActivityMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import { formatEur, formatLocalCurrency } from "@/lib/fx";
import { parseHostelsJson, parseStringArray } from "@/lib/utils";
import type { getDashboardData } from "@/server/services/dashboard";

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

function daysBetween(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * Redesigned Command Center (`/`) featuring a full-bleed photographic hero banner with Day 1–80 scrubber,
 * interactive 80-day JourneyTimelineRibbon, 4 Country Stage postcards, urgent deadlines, and road notes.
 */
export function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [roadSimDay, setRoadSimDay] = useState<number | null>(null);
  const [updatingTodoId, setUpdatingTodoId] = useState<string | null>(null);

  const referenceToday = "2026-12-05";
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
        image: data.activeTrip.coverImage || "/images/destinations/komodo-rinjani.png",
        alt: data.activeTrip.title,
        tagline: data.activeTrip.subtitle,
      };

  const focusWarnings = focusStop ? parseStringArray(focusStop.operationalWarningsJson) : [];
  const focusHostels = focusStop ? parseHostelsJson(focusStop.recommendedHostelsJson) : [];

  const urgentTodos = data.todos
    .filter((t) => t.status !== "DONE" && t.status !== "SKIPPED")
    .slice(0, 5);
  const priorityRisks = data.risks
    .filter((r) => r.status !== "MITIGATED" || r.verificationStatus === "NEEDS_LIVE_CHECK")
    .slice(0, 4);
  const pinnedNotes = data.notes.filter((n) => n.isPinned);

  async function toggleTodoDone(todoId: string, currentStatus: string): Promise<void> {
    setUpdatingTodoId(todoId);
    try {
      const nextStatus = currentStatus === "DONE" ? "TODO" : "DONE";
      const res = await fetch(withBasePath(`/api/todos/${todoId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to toggle todo:", error);
    } finally {
      setUpdatingTodoId(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* Full-Bleed Photographic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-950 text-white shadow-sm">
        <Image
          src={withBasePath(focusMedia.image)}
          alt={focusMedia.alt}
          width={1280}
          height={720}
          priority
          className="h-80 w-full object-cover opacity-75 transition-all duration-500 sm:h-[360px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/95 via-stone-950/65 to-stone-950/25" />

        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-8">
          {/* Top Hero Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-950/60 px-3.5 py-1.5 font-mono text-xs font-medium text-white backdrop-blur-md">
                <Compass className="h-4 w-4 text-amber-300" />
                {roadSimDay !== null
                  ? `Road Preview · Day ${activeDay?.dayNumber} of ${maxDayNumber}`
                  : daysUntilDeparture >= 0
                    ? `T-${daysUntilDeparture} days to departure`
                    : `${formatHumanRange(outboundDate, returnDate)}`}
              </span>
              {focusStop ? (
                <CountryBadge
                  countryCode={focusStop.stage.countryCode}
                  countryName={focusStop.stage.name}
                  showName
                />
              ) : null}
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-stone-950/75 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setRoadSimDay(null)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  roadSimDay === null
                    ? "bg-white text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                Pre-Trip
              </button>
              <button
                type="button"
                onClick={() => setRoadSimDay(roadSimDay ?? 2)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  roadSimDay !== null
                    ? "bg-white text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                Road Scrubber
              </button>
            </div>
          </div>

          {/* Bottom Hero Headline + Interactive Day Scrubber */}
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-amber-300">
                  {activeDay
                    ? `${activeDay.dayOfWeek}, ${formatFullDate(activeDay.date)} · ${focusStop?.location ?? ""}`
                    : formatHumanRange(outboundDate, returnDate)}
                </p>
                <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                  {roadSimDay !== null
                    ? (activeDay?.title ?? data.activeTrip.title)
                    : data.activeTrip.title}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-100">
                  {roadSimDay !== null
                    ? activeDay?.summary
                    : `${data.activePlan?.totalNights ?? data.stages.reduce((acc, s) => acc + s.nights, 0)} nights across ${data.stages.map((s) => s.name).join(", ")} · ${focusMedia.tagline}`}
                </p>
              </div>

              <Link
                href={focusStop ? `/itinerary?stop=${focusStop.slug}` : "/itinerary"}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-stone-950 shadow-sm hover:bg-stone-100 sm:self-auto"
              >
                Open in Itinerary <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Interactive Day Scrubber */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/20 bg-stone-950/75 px-4 py-2.5 backdrop-blur-md">
              <span className="font-mono text-xs font-medium text-stone-200">
                Scrub Trip Day:
              </span>
              <input
                type="range"
                min={1}
                max={maxDayNumber}
                value={roadSimDay ?? 2}
                onChange={(e) => setRoadSimDay(Number(e.target.value))}
                className="h-1.5 min-w-36 flex-1 cursor-pointer accent-amber-400"
                aria-label="Scrub trip day"
              />
              <select
                value={roadSimDay ?? 2}
                onChange={(e) => setRoadSimDay(Number(e.target.value))}
                className="rounded-lg border border-white/25 bg-stone-900 px-3 py-1.5 font-mono text-xs text-white focus:outline-none"
                aria-label="Select trip day"
              >
                {visibleDays.map((d) => (
                  <option key={d.id} value={d.dayNumber}>
                    D{d.dayNumber} · {d.date} ({d.countryCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Journey Ribbon */}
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
          stopSlug: d.stop.slug,
        }))}
        dateWindowLabel={formatHumanRange(
          outboundDate,
          data.activePlan?.returnLandNlDate ?? returnDate,
        )}
        activeDayNumber={activeDay?.dayNumber}
        onSelectDay={(dayNum) => setRoadSimDay(dayNum)}
      />

      {/* Country Stage Postcards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data.stages.map((st) => {
          const theme = getCountryTheme(st.countryCode, st.name);
          const used = st.inclusiveCalendarDays;
          const limit = st.visaLimitDays;
          const margin = limit - used;
          const nights = data.isCore94 && st.countryCode === "ID" ? 35 : st.nights;

          return (
            <Link
              key={st.id}
              href={`/itinerary?country=${st.countryCode}`}
              className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_1px_3px_rgba(28,25,23,0.06)] transition-all hover:-translate-y-0.5 hover:border-stone-400"
            >
              <div className="relative h-28 w-full overflow-hidden bg-stone-200">
                <Image
                  src={withBasePath(theme.image)}
                  alt={theme.name}
                  width={640}
                  height={360}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/35 to-transparent" />
                <div className="absolute inset-x-3.5 bottom-2.5 flex items-end justify-between gap-2">
                  <div>
                    <p className="font-serif text-[17px] font-semibold leading-tight text-white">{theme.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-stone-200">
                      {formatHumanRange(st.entryDate, st.exitDate)} · {nights}n
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                      margin <= 2
                        ? "bg-amber-400 text-stone-950"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {used}/{limit}d (+{margin}d)
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs">
                <span className="truncate font-medium text-stone-700">{st.arrivalCardName}</span>
                <span className="shrink-0 font-mono text-xs font-semibold text-stone-950">
                  €{st.dailyLivingRateEur}/n
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Budget + Execution Snapshot Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Scenario Budget
            </p>
            <Link href="/budget" className="text-xs font-semibold text-stone-800 hover:underline">
              Open FX →
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-stone-950">
              {formatEur(data.budgetSummary.scenarioTotalEur)}
            </span>
            <span className="font-mono text-xs text-stone-600">
              (base {formatEur(data.budgetSummary.plannedBaseEur)})
            </span>
          </div>
          <p className="mt-1.5 text-xs text-stone-600">
            Paid: <strong className="font-mono text-emerald-800">{formatEur(data.budgetSummary.actualSpentEur)}</strong>
            {" · "}Cash needed:{" "}
            <strong className="font-mono text-stone-900">
              {formatEur(data.budgetSummary.cashNeededScenarioEur)}
            </strong>
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Visa Guardrail
            </p>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" /> {data.stages.length} Clear
            </span>
          </div>
          <p className="mt-2 font-serif text-lg font-semibold leading-snug text-stone-950">
            {isSea
              ? data.isCore94
                ? "94n Core · 30d e-VOA + ext"
                : "100n + Flores · e-VOA + ext / C1"
              : (data.activePlan?.indonesiaVisaType ?? data.stages[0]?.visaType ?? "Verified")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            {isSea
              ? "Only bottleneck: Indonesia 30d e-VOA + 1 Bali extension (or 60d C1)."
              : `${data.stages.map((s) => `${s.countryCode}: ${s.inclusiveCalendarDays}/${s.visaLimitDays}d`).join(" · ")}`}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Pre-Trip Tasks
            </p>
            <Link href="/todos" className="text-xs font-semibold text-stone-800 hover:underline">
              Checklist →
            </Link>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-950">
            {data.todos.filter((t) => t.status === "DONE").length} / {data.todos.length}
          </p>
          <p className="mt-1.5 text-xs text-stone-600">
            {data.todos.filter((t) => t.phase === "VERIFICATION_AUDIT" && t.status !== "DONE").length}{" "}
            live verification checks remaining
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              One-Bag Gear
            </p>
            <Link href="/gear" className="text-xs font-semibold text-stone-800 hover:underline">
              Open /gear →
            </Link>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-950">
            {data.gearSummary.packedCount} / {data.gearSummary.totalCount} packed
          </p>
          <p className="mt-1.5 font-mono text-xs text-stone-600">
            {data.gearSummary.inBagWeightKg.toFixed(2)} kg ·{" "}
            {data.gearSummary.inBagVolumeLiters.toFixed(1)}/40 L ·{" "}
            {formatEur(data.gearSummary.remainingSpendBudgetEur)} to buy
          </p>
        </Card>
      </div>

      {/* New Modules Strip: Route Map, Weather Checkpoint, Wishlist */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link href="/map" className="group">
          <Card className="h-full p-5 transition-colors group-hover:border-stone-400">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Route Map &amp; Pins
              </p>
              <span className="text-xs font-semibold text-stone-800 group-hover:underline">
                Open Map →
              </span>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-stone-950">
              {data.mapSummary.totalPins} pins · {data.mapSummary.totalRouteLegs} routes
            </p>
            <p className="mt-1.5 text-xs text-stone-600">
              {data.mapSummary.detourCount} off-route detours · {data.mapSummary.extraCount} extraordinary extras · {data.mapSummary.visitedCount} visited
            </p>
          </Card>
        </Link>

        <Link href="/weather" className="group">
          <Card className="h-full border-rose-200 bg-rose-50/40 p-5 transition-colors group-hover:border-rose-300">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-800">
                Weather Checkpoint
              </p>
              <span className="text-xs font-semibold text-rose-800 group-hover:underline">
                Forecast →
              </span>
            </div>
            <p className="mt-2 font-serif text-lg font-semibold text-stone-950">
              {data.weatherSummary.checkpoint
                ? data.weatherSummary.checkpoint.regionLabel
                : `${data.weatherSummary.totalSegments} seasonal windows`}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-700">
              {data.weatherSummary.checkpoint
                ? `${data.weatherSummary.checkpoint.dateRangeLabel} — check radar from Da Lat (alt: DLI → HAN)`
                : `${data.weatherSummary.drySegments} peak dry windows mapped`}
            </p>
          </Card>
        </Link>

        <Link href="/wishlist" className="group">
          <Card className="h-full p-5 transition-colors group-hover:border-stone-400">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                Shareable Wishlist (NL)
              </p>
              <span className="text-xs font-semibold text-stone-800 group-hover:underline">
                Verlanglijstje →
              </span>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-stone-950">
              {data.wishlistSummary.totalItems} gift ideas
            </p>
            <p className="mt-1.5 text-xs text-stone-600">
              {data.wishlistSummary.claimedCount} claimed · {data.wishlistSummary.receivedCount} received · 1-click NL share
            </p>
          </Card>
        </Link>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Next Urgent Actions + Risks */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-6">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4.5 w-4.5 text-stone-700" />
                <h2 className="font-serif text-lg font-semibold text-stone-950">
                  Next Urgent Deadlines
                </h2>
              </div>
              <Link href="/todos" className="text-xs font-semibold text-stone-700 hover:text-stone-950 hover:underline">
                View all {data.todos.length} →
              </Link>
            </div>

            <div className="mt-2 divide-y divide-stone-100">
              {urgentTodos.map((todo) => (
                <div key={todo.id} className="flex items-start gap-3 py-3.5">
                  <button
                    type="button"
                    disabled={updatingTodoId === todo.id}
                    onClick={() => toggleTodoDone(todo.id, todo.status)}
                    className="mt-0.5 shrink-0 text-stone-600 hover:text-emerald-700"
                    title="Mark as DONE"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-medium text-stone-600">
                        {todo.windowLabel}
                      </span>
                      <StatusPill value={todo.priority} />
                      <VerificationBadge status={todo.verificationStatus} />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-stone-950">{todo.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-700">{todo.description}</p>
                  </div>
                  {todo.linkedUrl ? (
                    <a
                      href={todo.linkedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-lg border border-stone-200 p-2 text-stone-600 hover:bg-stone-50 hover:text-stone-950"
                      title="Open verification/booking link"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4.5 w-4.5 text-amber-600" />
                <h2 className="font-serif text-lg font-semibold text-stone-950">
                  Live Verification &amp; Active Risks
                </h2>
              </div>
              <Link href="/risks" className="text-xs font-semibold text-stone-700 hover:text-stone-950 hover:underline">
                Full Risk Matrix →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {priorityRisks.map((risk) => (
                <div
                  key={risk.id}
                  className="rounded-xl border border-stone-200 bg-stone-50/80 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-950">{risk.title}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusPill value={risk.severity} />
                      <VerificationBadge status={risk.verificationStatus} />
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-700">{risk.builtInMitigation}</p>
                  <p className="mt-1.5 text-xs font-semibold text-stone-900">
                    Plan B: <span className="font-normal text-stone-700">{risk.planBAction}</span>
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Active Stop Focus Card + Pinned Operational Notes */}
        <div className="space-y-6 lg:col-span-5">
          {focusStop ? (
            <Card className="overflow-hidden">
              <div className="relative h-32 w-full bg-stone-900">
                <Image
                  src={withBasePath(focusMedia.image)}
                  alt={focusMedia.alt}
                  width={640}
                  height={360}
                  className="h-full w-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
                      {formatHumanRange(focusStop.startDate, focusStop.endDate)} ·{" "}
                      {focusStop.nights} nights
                    </p>
                    <h3 className="font-serif text-lg font-medium text-white">{focusStop.title}</h3>
                  </div>
                  <VerificationBadge status={focusStop.verificationStatus} />
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex items-center gap-1.5 text-xs text-stone-600">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {focusStop.location} · {focusStop.timezone}
                  </span>
                </div>

                {activeDay ? (
                  <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <div>
                      <p className="font-mono text-xs font-medium text-stone-600">
                        Day {activeDay.dayNumber} · {activeDay.dayOfWeek},{" "}
                        {formatHumanDateInline(activeDay.date)}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-stone-900">
                        {activeDay.title}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-600">{activeDay.summary}</p>
                    </div>
                    {activeDay.activities.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        {activeDay.activities.map((act) => {
                          const actMedia = getActivityMedia({
                            title: act.title,
                            category: act.category,
                            countryCode: activeDay.countryCode,
                            stopSlug: focusStop.slug,
                          });
                          return (
                            <div
                              key={act.id}
                              className="flex items-center gap-2.5 rounded-lg border border-stone-200 bg-white p-2"
                            >
                              <Image
                                src={withBasePath(actMedia.image)}
                                alt={actMedia.alt}
                                width={144}
                                height={104}
                                className="h-[52px] w-[72px] shrink-0 rounded-md object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded border px-1.5 py-0.5 text-xs font-semibold ${actMedia.meta.badgeClass}`}
                                  >
                                    {actMedia.meta.label}
                                  </span>
                                  {act.timeSlot ? (
                                    <span className="font-mono text-xs text-stone-600">
                                      {act.timeSlot}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-xs font-medium text-stone-900">
                                  {act.title}
                                </p>
                              </div>
                              {act.localCostAmount && act.localCurrency ? (
                                <span className="shrink-0 font-mono text-xs font-semibold text-stone-600">
                                  {formatLocalCurrency(act.localCostAmount, act.localCurrency)}
                                </span>
                              ) : act.eurCost ? (
                                <span className="shrink-0 font-mono text-xs font-semibold text-stone-600">
                                  {formatEur(act.eurCost)}
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {focusHostels.length > 0 ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Verified Hostel Shortlist
                    </p>
                    <ul className="mt-1.5 space-y-1.5">
                      {focusHostels.map((h) => (
                        <li
                          key={h.name}
                          className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-1.5 text-xs"
                        >
                          <span className="font-medium text-stone-800">{h.name}</span>
                          <span className="font-mono text-xs text-stone-600">{h.priceRange}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {focusWarnings.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                      Mandatory Ground Alerts
                    </p>
                    {focusWarnings.map((w) => (
                      <div
                        key={w}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950"
                      >
                        {w}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href={`/itinerary?stop=${focusStop.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-900 hover:underline"
                  >
                    Open stop &amp; edit booking <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/calendar"
                    className="text-xs font-medium text-stone-600 hover:text-stone-900"
                  >
                    Export .ics
                  </Link>
                </div>
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-stone-700" />
                <h2 className="font-serif text-base font-medium text-stone-900">
                  Pinned Reference Notes
                </h2>
              </div>
              <span className="font-mono text-xs text-stone-400">
                {pinnedNotes.length} pinned
              </span>
            </div>
            <div className="mt-3 space-y-3">
              {pinnedNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5"
                >
                  <p className="text-xs font-semibold text-stone-900">{note.title}</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-stone-600">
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

function formatHumanDateInline(isoDate: string): string {
  return formatFullDate(isoDate);
}
