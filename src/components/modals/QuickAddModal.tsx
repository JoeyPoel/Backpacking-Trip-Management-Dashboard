"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { withBasePath } from "@/lib/base-path";

type QuickAddTab = "task" | "expense" | "link" | "note";

/**
 * Global `+ Add` modal allowing quick creation of Tasks, Expenses (with ECB FX conversion), Booking Links, and Road Notes.
 */
export function QuickAddModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<QuickAddTab>("task");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Task state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskWindow, setTaskWindow] = useState("On the Road");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState("HIGH");

  // Expense state
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCurrency, setExpCurrency] = useState("IDR");
  const [expPillar, setExpPillar] = useState("DAILY_LIVING_ATM");

  // Link state
  const [lnkTitle, setLnkTitle] = useState("");
  const [lnkUrl, setLnkUrl] = useState("");
  const [lnkCategory, setLnkCategory] = useState("HOSTELS");
  const [lnkWhen, setLnkWhen] = useState("Reference");

  // Note state
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [notePinned, setNotePinned] = useState(true);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);

    try {
      let res: Response;
      if (tab === "task") {
        res = await fetch(withBasePath("/api/todos"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: taskTitle,
            phase: "ON_THE_ROAD_T72H",
            windowLabel: taskWindow || "Custom",
            dueDate: taskDueDate || null,
            priority: taskPriority,
          }),
        });
      } else if (tab === "expense") {
        res = await fetch(withBasePath("/api/budget/items"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: expTitle,
            pillar: expPillar,
            localAmount: Number(expAmount || 0),
            localCurrency: expCurrency,
            isPaid: true,
          }),
        });
      } else if (tab === "link") {
        res = await fetch(withBasePath("/api/links"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: lnkTitle,
            url: lnkUrl,
            category: lnkCategory,
            whenToUse: lnkWhen,
          }),
        });
      } else {
        res = await fetch(withBasePath("/api/notes"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: noteTitle,
            content: noteContent,
            isPinned: notePinned,
          }),
        });
      }

      if (!res.ok) {
        const body = (await res.json()) as { error?: unknown };
        setErrorMsg(typeof body.error === "string" ? body.error : "Validation failed. Check inputs.");
        return;
      }

      setTaskTitle("");
      setExpTitle("");
      setExpAmount("");
      setLnkTitle("");
      setLnkUrl("");
      setNoteTitle("");
      setNoteContent("");
      router.refresh();
      onClose();
    } catch (error: unknown) {
      console.error("Quick add error:", error);
      setErrorMsg("Network error while saving.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-zinc-900">Quick Add Trip Item</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-zinc-200 px-5">
          {(
            [
              { id: "task", label: "Task" },
              { id: "expense", label: "Expense" },
              { id: "link", label: "Link" },
              { id: "note", label: "Road Note" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setErrorMsg(null);
              }}
              className={`border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? "border-zinc-900 text-zinc-900"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-5">
          {errorMsg ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {errorMsg}
            </div>
          ) : null}

          {tab === "task" && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Task Title</label>
                <input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Message Wanua on WhatsApp to confirm pickup"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Window Label</label>
                  <input
                    value={taskWindow}
                    onChange={(e) => setTaskWindow(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Due Date (Optional)</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>
            </>
          )}

          {tab === "expense" && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Expense Description</label>
                <input
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g., GrabBike Canggu → Seminyak"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Amount</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="35000"
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 font-mono text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Currency (ECB Auto-FX)</label>
                  <select
                    value={expCurrency}
                    onChange={(e) => setExpCurrency(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="THB">THB (฿)</option>
                    <option value="MYR">MYR (RM)</option>
                    <option value="SGD">SGD (S$)</option>
                    <option value="IDR">IDR (Rp)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Budget Pillar</label>
                <select
                  value={expPillar}
                  onChange={(e) => setExpPillar(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                >
                  <option value="PRE_TRIP_FIXED">Pre-Trip Fixed</option>
                  <option value="INTRA_ASIA_TRANSPORT">Intra-Asia & Overland Transport</option>
                  <option value="HEADLINE_ACTIVITIES">Headline Activities</option>
                  <option value="DAILY_LIVING_ATM">Daily Living & ATM</option>
                </select>
              </div>
            </>
          )}

          {tab === "link" && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Portal / Booking Name</label>
                <input
                  required
                  value={lnkTitle}
                  onChange={(e) => setLnkTitle(e.target.value)}
                  placeholder="e.g., Hostelworld Booking Confirmation"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">URL</label>
                <input
                  required
                  type="url"
                  value={lnkUrl}
                  onChange={(e) => setLnkUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700">Category</label>
                  <select
                    value={lnkCategory}
                    onChange={(e) => setLnkCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  >
                    <option value="FLIGHTS">Flights</option>
                    <option value="TRAINS_BUSES">Trains & Buses</option>
                    <option value="FERRIES_BOATS">Ferries & Boats</option>
                    <option value="VISAS_ARRIVAL_CARDS">Visas & Arrival Cards</option>
                    <option value="PARKS_TICKETS">Parks & Tickets</option>
                    <option value="HOSTELS">Hostels</option>
                    <option value="INSURANCE_HEALTH">Insurance & Health</option>
                    <option value="ADVISORIES_SAFETY">Advisories & Safety</option>
                    <option value="MONEY_ESIM">Money & eSIM</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700">When to Use</label>
                  <input
                    value={lnkWhen}
                    onChange={(e) => setLnkWhen(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {tab === "note" && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Note Title</label>
                <input
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g., Pai Hostel Locker Combo"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700">Content</label>
                <textarea
                  required
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Operational reminder or road note..."
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-700">
                <input
                  type="checkbox"
                  checked={notePinned}
                  onChange={(e) => setNotePinned(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                Pin to Command Dashboard
              </label>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
