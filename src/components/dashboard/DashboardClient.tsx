"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Pin,
  ShieldCheck,
} from "lucide-react";
import { Card, PageHeader, StatusPill, VerificationBadge } from "@/components/ui/Primitives";
import { formatEur } from "@/lib/fx";
import { parseHostelsJson, parseStringArray } from "@/lib/utils";
import type { getDashboardData } from "@/server/services/dashboard";

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

function daysBetween(fromIso: string, toIso: string): number {
  const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
  const toMs = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((toMs - fromMs) / 86400000);
}

/**
 * Interactive Command Dashboard (`/`) with countdown/on-the-road mode toggle,
 * 4-country visa health strip, live budget progress, urgent deadlines, and next-stop focus.
 */
export function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [roadSimDay, setRoadSimDay] = useState<number | null>(null);
  const [updatingTodoId, setUpdatingTodoId] = useState<string | null>(null);

  const referenceToday = "2026-12-05";
  const outboundDate = data.activePlan?.outboundDate ?? "2027-07-05";
  const daysUntilDeparture = daysBetween(referenceToday, outboundDate);

  const visibleDays = data.is73 ? data.days.slice(0, 76) : data.days;
  const activeDay =
    roadSimDay !== null
      ? (visibleDays.find((d) => d.dayNumber === roadSimDay) ?? visibleDays[0])
      : visibleDays.find((d) => d.dayNumber === 2) ?? visibleDays[0];

  const focusStop = activeDay
    ? data.stops.find((s) => s.id === activeDay.stopId) ?? data.stops[1]
    : data.stops[1];

  const focusWarnings = focusStop ? parseStringArray(focusStop.operationalWarningsJson) : [];
  const focusHostels = focusStop ? parseHostelsJson(focusStop.recommendedHostelsJson) : [];

  const urgentTodos = data.todos.filter((t) => t.status !== "DONE" && t.status !== "SKIPPED").slice(0, 6);
  const priorityRisks = data.risks
    .filter((r) => r.status !== "MITIGATED" || r.verificationStatus === "NEEDS_LIVE_CHECK")
    .slice(0, 5);

  const pinnedNotes = data.notes.filter((n) => n.isPinned);

  async function toggleTodoDone(todoId: string, currentStatus: string): Promise<void> {
    setUpdatingTodoId(todoId);
    try {
      const nextStatus = currentStatus === "DONE" ? "TODO" : "DONE";
      const res = await fetch(`/api/todos/${todoId}`, {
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
    <div className="space-y-6">
      <PageHeader
        title="Command Center"
        subtitle={
          data.activePlan
            ? `${data.activePlan.name} · ${data.activePlan.outboundDate} → ${data.activePlan.returnLandNlDate}`
            : "Southeast Asia 2027 Solo Backpacking"
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setRoadSimDay(null)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  roadSimDay === null ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Pre-Trip (T-{daysUntilDeparture}d)
              </button>
              <button
                type="button"
                onClick={() => setRoadSimDay(roadSimDay ?? 2)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  roadSimDay !== null ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                On-the-Road Day
              </button>
            </div>
            {roadSimDay !== null ? (
              <select
                value={roadSimDay}
                onChange={(e) => setRoadSimDay(Number(e.target.value))}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-800"
                aria-label="Select simulated trip day"
              >
                {visibleDays.map((d) => (
                  <option key={d.id} value={d.dayNumber}>
                    Day {d.dayNumber} · {d.date} ({d.countryCode})
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        }
      />

      {/* Top Status Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {roadSimDay !== null ? "Active Road Simulation" : "Departure Countdown"}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-zinc-900">
            {roadSimDay !== null
              ? `Day ${activeDay?.dayNumber ?? 1} / ${data.activePlan?.totalDaysDoorToDoor ?? 80}`
              : `${daysUntilDeparture} days`}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {roadSimDay !== null
              ? `${activeDay?.date} · ${activeDay?.title}`
              : `Mon Jul 5, 2027 (AMS/DUS → BKK)`}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Visa Compliance (4 Countries)
            </p>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3 w-3" /> All Clear
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5 font-mono text-[11px] tabular-nums">
            {data.stages.map((st) => {
              const used = data.is73 ? st.inclusiveCalendarDays73 : st.inclusiveCalendarDays;
              const limit = data.is73 ? st.visaLimitDays73 : st.visaLimitDays;
              const margin = limit - used;
              return (
                <div key={st.id} className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1">
                  <div className="font-semibold text-zinc-800">{st.countryCode}</div>
                  <div className="text-zinc-600">
                    {used}/{limit}d
                  </div>
                  <div className={margin <= 2 ? "text-amber-700" : "text-emerald-700"}>
                    +{margin}d
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Base + Scenario Budget
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-900">
              {formatEur(data.budgetSummary.scenarioTotalEur)}
            </span>
            <span className="font-mono text-xs text-zinc-500">
              (base {formatEur(data.budgetSummary.plannedBaseEur)})
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
            <span>
              Actual spent:{" "}
              <strong className="font-mono text-zinc-800">
                {formatEur(data.budgetSummary.actualSpentEur)}
              </strong>
            </span>
            <Link href="/budget" className="font-medium text-zinc-900 hover:underline">
              Details →
            </Link>
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Execution Progress
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-zinc-900">
            {data.todos.filter((t) => t.status === "DONE").length} / {data.todos.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {data.todos.filter((t) => t.phase === "VERIFICATION_AUDIT" && t.status !== "DONE").length}{" "}
            pre-booking checks open ·{" "}
            <Link href="/todos" className="font-medium text-zinc-900 hover:underline">
              Open Checklist
            </Link>
          </p>
        </Card>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Next Urgent Actions + Risks */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-zinc-700" />
                <h2 className="text-sm font-semibold text-zinc-900">Next Urgent Deadlines</h2>
              </div>
              <Link href="/todos" className="text-xs font-medium text-zinc-600 hover:text-zinc-900">
                View all {data.todos.length} →
              </Link>
            </div>

            <div className="mt-3 divide-y divide-zinc-100">
              {urgentTodos.map((todo) => (
                <div key={todo.id} className="flex items-start gap-3 py-3">
                  <button
                    type="button"
                    disabled={updatingTodoId === todo.id}
                    onClick={() => toggleTodoDone(todo.id, todo.status)}
                    className="mt-0.5 shrink-0 text-zinc-400 hover:text-emerald-600"
                    title="Mark as DONE"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-medium text-zinc-500">
                        {todo.windowLabel}
                      </span>
                      <StatusPill value={todo.priority} />
                      <VerificationBadge status={todo.verificationStatus} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-zinc-900">{todo.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-600">{todo.description}</p>
                  </div>
                  {todo.linkedUrl ? (
                    <a
                      href={todo.linkedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-md border border-zinc-200 p-1.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                      title="Open verification/booking link"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-semibold text-zinc-900">
                  Live Verification & Active Risks
                </h2>
              </div>
              <Link href="/risks" className="text-xs font-medium text-zinc-600 hover:text-zinc-900">
                Full Risk Matrix →
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {priorityRisks.map((risk) => (
                <div
                  key={risk.id}
                  className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900">{risk.title}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusPill value={risk.severity} />
                      <VerificationBadge status={risk.verificationStatus} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-zinc-600">{risk.builtInMitigation}</p>
                  <p className="mt-1 text-[11px] font-medium text-zinc-800">
                    Plan B: <span className="font-normal text-zinc-600">{risk.planBAction}</span>
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Focus Stop Card + Pinned Operational Notes */}
        <div className="space-y-6 lg:col-span-5">
          {focusStop ? (
            <Card className="p-5">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-zinc-900">
                    {roadSimDay !== null ? `Day ${activeDay?.dayNumber} Focus` : "First Ground Stop Focus"}
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">
                  {focusStop.startDate} → {focusStop.endDate} ({data.is73 ? focusStop.nights73 : focusStop.nights}n)
                </span>
              </div>

              <div className="mt-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-zinc-900">{focusStop.title}</h3>
                    <VerificationBadge status={focusStop.verificationStatus} />
                  </div>
                  <p className="text-xs text-zinc-500">
                    {focusStop.location} · {focusStop.timezone}
                  </p>
                </div>

                {activeDay ? (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                    <p className="font-mono text-[11px] font-medium text-blue-800">
                      {activeDay.dayOfWeek} {activeDay.date}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-zinc-900">{activeDay.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-600">{activeDay.summary}</p>
                  </div>
                ) : null}

                {focusHostels.length > 0 ? (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Verified Hostel Shortlist
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {focusHostels.map((h) => (
                        <li
                          key={h.name}
                          className="flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-medium text-zinc-800">{h.name}</span>
                          <span className="font-mono text-[11px] text-zinc-600">{h.priceRange}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {focusWarnings.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                      Mandatory Ground Alerts
                    </p>
                    {focusWarnings.map((w) => (
                      <div
                        key={w}
                        className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900"
                      >
                        {w}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href={`/itinerary?stop=${focusStop.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 hover:underline"
                  >
                    Open stop & edit booking <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/calendar"
                    className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
                  >
                    Export .ics
                  </Link>
                </div>
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div className="flex items-center gap-2">
                <Pin className="h-4 w-4 text-zinc-700" />
                <h2 className="text-sm font-semibold text-zinc-900">Pinned Reference Notes</h2>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">{pinnedNotes.length} pinned</span>
            </div>
            <div className="mt-3 space-y-3">
              {pinnedNotes.map((note) => (
                <div key={note.id} className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3">
                  <p className="text-xs font-semibold text-zinc-900">{note.title}</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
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
