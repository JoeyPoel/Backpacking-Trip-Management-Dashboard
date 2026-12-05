"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { Card, PageHeader, VerificationBadge } from "@/components/ui/Primitives";
import {
  convertToEur,
  ECB_RATES_2026_12_04,
  formatEur,
  type SupportedCurrency,
} from "@/lib/fx";
import type { getBudgetData } from "@/server/services/domain";

type BudgetData = Awaited<ReturnType<typeof getBudgetData>>;

const PILLAR_TITLES: Record<string, string> = {
  PRE_TRIP_FIXED: "1. Pre-Trip Fixed Costs (€1,271.60)",
  INTRA_ASIA_TRANSPORT: "2. Intra-Asia & Overland Transport (€601.01)",
  HEADLINE_ACTIVITIES: "3. Headline Bucket-List Activities (€1,035.99)",
  DAILY_LIVING_ATM: "4. Daily Living & ATM Friction (€2,024.44)",
};

/**
 * Budget & Scenario Tracker (`/budget`) displaying the exact 4-pillar €4,933.05 model,
 * interactive Modular Scenario Toggles, 73-night comparison (€4,781.26), and local-currency expense logger.
 */
export function BudgetClient({ data }: { data: BudgetData }) {
  const router = useRouter();
  const [actualDrafts, setActualDrafts] = useState<
    Record<string, { amount: string; currency: SupportedCurrency }>
  >({});

  const [newTitle, setNewTitle] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newCurrency, setNewCurrency] = useState<SupportedCurrency>("IDR");
  const [newPillar, setNewPillar] = useState("DAILY_LIVING_ATM");

  async function toggleScenario(id: string, isEnabled: boolean, deltaEur?: number): Promise<void> {
    try {
      const res = await fetch(`/api/budget/toggles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled, ...(deltaEur !== undefined ? { deltaEur } : {}) }),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to toggle scenario:", error);
    }
  }

  async function updateBudgetItem(id: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const res = await fetch(`/api/budget/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to update budget item:", error);
    }
  }

  async function addExpense(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newTitle.trim() || !newAmount) return;
    try {
      const res = await fetch("/api/budget/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          pillar: newPillar,
          localAmount: Number(newAmount),
          localCurrency: newCurrency,
          isPaid: true,
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewAmount("");
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to add expense:", error);
    }
  }

  async function deleteExpense(id: string): Promise<void> {
    try {
      const res = await fetch(`/api/budget/items/${id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to delete expense:", error);
    }
  }

  const pillars = Object.keys(PILLAR_TITLES);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budget & Scenario Tracker"
        subtitle="ECB 4 Dec 2026 spot rates: €1 = $1.0801 USD = £0.83413 GBP = 36.783 THB = 4.5235 MYR = 1.4002 SGD = 19,880.54 IDR."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {data.is73 ? "73n Plan B Base" : "77n Carry-On Base"}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900">
            {formatEur(data.totals.effectiveBaseEur)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            77n audit base: €4,933.05 (€64.07/night)
          </p>
        </Card>

        <Card className="border-zinc-900 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Scenario-Adjusted Total
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900">
            {formatEur(data.totals.scenarioTotalEur)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {data.toggles.filter((t) => t.isEnabled).length} active modular toggles
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Actual Logged Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {formatEur(data.totals.actualSpentEur)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {data.items.filter((i) => i.isPaid).length} of {data.items.length} items paid
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            73-Night Zero-Ext Alt
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900">
            {formatEur(4781.26)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Saves €151.79 vs 77n base (29d e-VOA)
          </p>
        </Card>
      </div>

      {/* Modular Scenario Toggles */}
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-zinc-900">
          Modular Scenario Toggles (Instant Recalculation)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.toggles.map((t) => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-3 rounded-lg border p-3 transition-colors ${
                t.isEnabled
                  ? "border-zinc-900 bg-zinc-50"
                  : "border-zinc-200 bg-white"
              }`}
            >
              <label className="flex flex-1 cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={t.isEnabled}
                  onChange={(e) => toggleScenario(t.id, e.target.checked)}
                  className="mt-0.5 rounded border-zinc-300"
                />
                <div>
                  <p className="text-xs font-semibold text-zinc-900">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">{t.description}</p>
                </div>
              </label>
              <div className="shrink-0 text-right">
                <span
                  className={`font-mono text-xs font-semibold ${
                    t.deltaEur < 0 ? "text-emerald-700" : "text-zinc-900"
                  }`}
                >
                  {t.deltaEur >= 0 ? `+${formatEur(t.deltaEur)}` : formatEur(t.deltaEur)}
                </span>
                {t.minDeltaEur !== null && t.maxDeltaEur !== null ? (
                  <div className="mt-1">
                    <input
                      type="number"
                      min={t.minDeltaEur}
                      max={t.maxDeltaEur}
                      value={t.deltaEur}
                      onChange={(e) =>
                        toggleScenario(t.id, t.isEnabled, Number(e.target.value))
                      }
                      className="w-20 rounded border border-zinc-200 px-1.5 py-0.5 text-right font-mono text-[10px]"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Log Ad-Hoc Expense */}
      <Card className="p-4">
        <form onSubmit={addExpense} className="flex flex-wrap items-center gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Log ad-hoc road expense (e.g., Batu Bolong surfboard rental)..."
            className="min-w-52 flex-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Amount"
            className="w-24 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-mono text-xs"
          />
          <select
            value={newCurrency}
            onChange={(e) => setNewCurrency(e.target.value as SupportedCurrency)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
          >
            {(Object.keys(ECB_RATES_2026_12_04) as SupportedCurrency[]).map((cur) => (
              <option key={cur} value={cur}>
                {cur}
              </option>
            ))}
          </select>
          <select
            value={newPillar}
            onChange={(e) => setNewPillar(e.target.value)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
          >
            {pillars.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log ({newAmount ? formatEur(convertToEur(Number(newAmount), newCurrency)) : "€0.00"})
          </button>
        </form>
      </Card>

      {/* 4-Pillar Line-by-Line Table */}
      <div className="space-y-4">
        {pillars.map((pillar) => {
          const pillarItems = data.items.filter((i) => i.pillar === pillar);
          const pillarPlanned = pillarItems.reduce((acc, i) => acc + i.plannedEur, 0);
          const pillarActual = pillarItems.reduce(
            (acc, i) => acc + (i.isPaid && i.actualPaidEur != null ? i.actualPaidEur : 0),
            0,
          );

          return (
            <Card key={pillar} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
                <h3 className="text-xs font-semibold text-zinc-900">{PILLAR_TITLES[pillar]}</h3>
                <div className="font-mono text-xs text-zinc-600">
                  Planned: <strong className="text-zinc-900">{formatEur(pillarPlanned)}</strong> ·
                  Actual: <strong className="text-emerald-700">{formatEur(pillarActual)}</strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-100 text-[10px] uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-4 py-2">Paid</th>
                      <th className="px-4 py-2">Line Item</th>
                      <th className="px-4 py-2">Local Rate</th>
                      <th className="px-4 py-2 text-right">Planned EUR</th>
                      <th className="px-4 py-2 text-right">Actual Spend Logger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {pillarItems.map((item) => {
                      const draft = actualDrafts[item.id] ?? {
                        amount:
                          item.actualLocalAmount != null
                            ? String(item.actualLocalAmount)
                            : item.actualPaidEur != null
                              ? String(item.actualPaidEur)
                              : "",
                        currency: (item.actualLocalCurrency ??
                          (item.localCurrency && item.localCurrency in ECB_RATES_2026_12_04
                            ? item.localCurrency
                            : "EUR")) as SupportedCurrency,
                      };

                      return (
                        <tr key={item.id}>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateBudgetItem(item.id, {
                                  isPaid: !item.isPaid,
                                  ...(item.actualPaidEur == null && !item.isPaid
                                    ? { actualPaidEur: item.plannedEur }
                                    : {}),
                                })
                              }
                              className={`flex h-4 w-4 items-center justify-center rounded border ${
                                item.isPaid
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : "border-zinc-300 bg-white"
                              }`}
                              aria-label={`Mark ${item.title} paid`}
                            >
                              {item.isPaid ? <Check className="h-3 w-3" /> : null}
                            </button>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-medium text-zinc-900">{item.title}</span>
                              <VerificationBadge status={item.verificationStatus} />
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                            {item.localPriceText}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-zinc-900">
                            {formatEur(item.plannedEur)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              <input
                                type="number"
                                step="0.01"
                                value={draft.amount}
                                onChange={(e) =>
                                  setActualDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: { ...draft, amount: e.target.value },
                                  }))
                                }
                                placeholder={String(item.plannedEur)}
                                className="w-20 rounded border border-zinc-200 px-1.5 py-1 text-right font-mono text-[11px]"
                              />
                              <select
                                value={draft.currency}
                                onChange={(e) =>
                                  setActualDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: {
                                      ...draft,
                                      currency: e.target.value as SupportedCurrency,
                                    },
                                  }))
                                }
                                className="rounded border border-zinc-200 px-1 py-1 font-mono text-[10px]"
                              >
                                {(Object.keys(ECB_RATES_2026_12_04) as SupportedCurrency[]).map(
                                  (cur) => (
                                    <option key={cur} value={cur}>
                                      {cur}
                                    </option>
                                  ),
                                )}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  updateBudgetItem(item.id, {
                                    isPaid: true,
                                    actualLocalAmount: draft.amount ? Number(draft.amount) : null,
                                    actualLocalCurrency: draft.currency,
                                  })
                                }
                                className="rounded bg-zinc-900 px-2 py-1 text-[10px] font-medium text-white"
                              >
                                Save
                              </button>
                              {item.isUserCreated ? (
                                <button
                                  type="button"
                                  onClick={() => deleteExpense(item.id)}
                                  className="p-1 text-zinc-400 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
