"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Plus, Trash2 } from "lucide-react";
import { withBasePath } from "@/lib/base-path";
import {
  Card,
  CountryBadge,
  PageHeader,
  StatusPill,
  VerificationBadge,
} from "@/components/ui/Primitives";
import type { getTodosData } from "@/server/services/domain";

type TodosData = Awaited<ReturnType<typeof getTodosData>>;

const PHASE_LABELS: Record<string, string> = {
  PRE_TRIP_URGENT: "1. Urgent Cutoffs (Dec 5 – Dec 31, 2026)",
  FLIGHT_LOCK: "2. Intercontinental Flight Lock (Jan 11 – Feb 28, 2027)",
  REGIONAL_AND_BEDS: "3. Regional Flights & Peak Beds (Mar 1 – Apr 9, 2027)",
  RAIL_RELEASE: "4. SRT Sleeper #9 Release (Apr 10, 2027 · T-90d)",
  HEALTH_AND_INSURANCE: "5. Dutch Vaccines & Travel Insurance (May 2027)",
  INDONESIA_QUOTAS: "6. Indonesia Quotas, KAI H-45 & eSIM (Jun 20 – Jul 15, 2027)",
  ON_THE_ROAD_T72H: "7. On-the-Road T-72h Border & Park Triggers",
  VERIFICATION_AUDIT: "8. 10-Minute Pre-Booking Verification Audit (6 Checks)",
  PACKING_AND_FINANCE: "9. Banking Cards & 40L Carry-On Packing",
};

/**
 * To-Do List & Verification Center (`/todos`) with warm stone editorial styling,
 * phase progress bars, booking reference input, and inline task creation.
 */
export function TodosClient({ todos }: { todos: TodosData }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [phaseFilter, setPhaseFilter] = useState("ALL");
  const [refDrafts, setRefDrafts] = useState<Record<string, string>>({});
  const [newTitle, setNewTitle] = useState("");
  const [newPhase, setNewPhase] = useState("ON_THE_ROAD_T72H");
  const [newWindow, setNewWindow] = useState("Custom");
  const [newDue, setNewDue] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const doneCount = todos.filter((t) => t.status === "DONE").length;
  const phases = Object.keys(PHASE_LABELS);

  const visibleTodos = todos.filter((t) => {
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    if (phaseFilter !== "ALL" && t.phase !== phaseFilter) return false;
    return true;
  });

  async function updateTodo(id: string, data: Record<string, unknown>): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/todos/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to update todo:", error);
    }
  }

  async function deleteTodo(id: string): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/todos/${id}`), { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to delete todo:", error);
    }
  }

  async function handleAddTodo(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setIsAdding(true);
    try {
      const res = await fetch(withBasePath("/api/todos"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          phase: newPhase,
          windowLabel: newWindow || "Custom",
          dueDate: newDue || null,
          priority: "MEDIUM",
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewDue("");
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to create todo:", error);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="To-Do List & Verification Center"
        subtitle={`${doneCount} of ${todos.length} tasks completed across Dec 2026–Sep 2027 pre-trip windows, T-72h border checks, and 6 live verification audits.`}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <form onSubmit={handleAddTodo} className="flex flex-wrap items-center gap-2">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add custom task or reminder..."
              className="min-w-52 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs focus:border-stone-900 focus:outline-none"
            />
            <select
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value)}
              className="rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
            >
              {phases.map((p) => (
                <option key={p} value={p}>
                  {PHASE_LABELS[p]}
                </option>
              ))}
            </select>
            <input
              value={newWindow}
              onChange={(e) => setNewWindow(e.target.value)}
              placeholder="Window"
              className="w-24 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
            />
            <input
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              className="rounded-xl border border-stone-200 px-2 py-1.5 font-mono text-xs"
            />
            <button
              type="submit"
              disabled={isAdding}
              className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </Card>

        <Card className="flex flex-wrap items-center gap-2 p-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="TODO">TODO</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="DONE">DONE</option>
            <option value="SKIPPED">SKIPPED</option>
          </select>
          <select
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
            className="flex-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Phases</option>
            {phases.map((p) => (
              <option key={p} value={p}>
                {PHASE_LABELS[p]}
              </option>
            ))}
          </select>
        </Card>
      </div>

      <div className="space-y-5">
        {phases.map((phase) => {
          const phaseTasks = visibleTodos.filter((t) => t.phase === phase);
          if (phaseTasks.length === 0) return null;
          const phaseDone = phaseTasks.filter((t) => t.status === "DONE").length;
          const pct = Math.round((phaseDone / phaseTasks.length) * 100);

          return (
            <Card key={phase} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3">
                <h2 className="font-serif text-sm font-medium text-stone-900">
                  {PHASE_LABELS[phase]}
                </h2>
                <div className="flex items-center gap-2.5">
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-[11px] text-stone-600">
                    {phaseDone}/{phaseTasks.length}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-stone-100">
                {phaseTasks.map((task) => {
                  const isDone = task.status === "DONE";
                  const refValue = refDrafts[task.id] ?? task.bookingRef ?? "";

                  return (
                    <div key={task.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                      <button
                        type="button"
                        onClick={() => updateTodo(task.id, { status: isDone ? "TODO" : "DONE" })}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isDone
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-stone-300 bg-white hover:border-stone-500"
                        }`}
                        aria-label={`Toggle ${task.title}`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-stone-500">
                            {task.windowLabel}
                          </span>
                          <StatusPill value={task.priority} />
                          <StatusPill value={task.status} />
                          <VerificationBadge status={task.verificationStatus} />
                          {task.stop ? (
                            <CountryBadge countryCode={task.stop.stage.countryCode} />
                          ) : null}
                        </div>
                        <p
                          className={`mt-1 text-sm font-medium ${
                            isDone ? "text-stone-400 line-through" : "text-stone-900"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description ? (
                          <p className="mt-0.5 text-xs text-stone-600">{task.description}</p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <input
                          value={refValue}
                          onChange={(e) =>
                            setRefDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          placeholder="Ref / PNR"
                          className="w-24 rounded-lg border border-stone-200 px-2 py-1 font-mono text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => updateTodo(task.id, { bookingRef: refValue || null })}
                          className="rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                        >
                          Save Ref
                        </button>
                        {task.linkedUrl ? (
                          <a
                            href={task.linkedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:text-stone-900"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                        {task.isUserCreated ? (
                          <button
                            type="button"
                            onClick={() => deleteTodo(task.id)}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-400 hover:text-rose-600"
                            aria-label="Delete custom task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
