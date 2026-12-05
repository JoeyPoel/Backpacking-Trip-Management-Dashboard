"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { Card, CountryBadge, PageHeader, VerificationBadge } from "@/components/ui/Primitives";
import { getActivityMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import {
  convertToEur,
  ECB_RATES_2026_12_04,
  formatEur,
  type SupportedCurrency,
} from "@/lib/fx";
import type { getBudgetData } from "@/server/services/domain";

type BudgetData = Awaited<ReturnType<typeof getBudgetData>>;

const PILLAR_LABELS: Record<string, string> = {
  PRE_TRIP_FIXED: "1. Pre-Trip Fixed Costs",
  INTRA_ASIA_TRANSPORT: "2. Intra-Asia / Intercity Transport",
  HEADLINE_ACTIVITIES: "3. Headline Bucket-List Activities",
  DAILY_LIVING_ATM: "4. Daily Living & Cash / ATM",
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
  const [includeGearSpend, setIncludeGearSpend] = useState(false);
  const [gearTierForCombined, setGearTierForCombined] = useState<"BUDGET" | "MID_RANGE">("BUDGET");

  const [newTitle, setNewTitle] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newCurrency, setNewCurrency] = useState<SupportedCurrency>("IDR");
  const [newPillar, setNewPillar] = useState("DAILY_LIVING_ATM");

  async function toggleScenario(id: string, isEnabled: boolean, deltaEur?: number): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/budget/toggles/${id}`), {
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
      const res = await fetch(withBasePath(`/api/budget/items/${id}`), {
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
      const res = await fetch(withBasePath("/api/budget/items"), {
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
      const res = await fetch(withBasePath(`/api/budget/items/${id}`), { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to delete expense:", error);
    }
  }

  const pillars = Object.keys(PILLAR_LABELS);
  const isSea = data.activeTrip.slug === "sea-2027-solo";
  const totalNights = data.activePlan?.totalNights || 1;
  const perNightEur = data.totals.effectiveBaseEur / totalNights;

  const fxRefDate = data.activePlan?.fxReferenceDate ?? "2026-12-04";
  let fxSummaryLine =
    "ECB 4 Dec 2026 spot rates: €1 = $1.0801 USD = £0.83413 GBP = 36.783 THB = 4.5235 MYR = 1.4002 SGD = 19,880.54 IDR.";
  if (!isSea && data.activePlan?.fxRatesJson) {
    try {
      const fx = JSON.parse(data.activePlan.fxRatesJson) as Record<string, number>;
      const pairs = Object.entries(fx)
        .filter(([k]) => k !== "EUR")
        .map(([k, v]) => `1 EUR = ${v} ${k}`);
      fxSummaryLine =
        pairs.length > 0
          ? `FX Reference (${fxRefDate}): ${pairs.join(" · ")}`
          : `FX Reference (${fxRefDate}) · Base Currency: ${data.activeTrip.homeCurrency}`;
    } catch {
      fxSummaryLine = `Base Currency: ${data.activeTrip.homeCurrency}`;
    }
  } else if (!isSea) {
    fxSummaryLine = `FX Reference (${fxRefDate}) · Base Currency: ${data.activeTrip.homeCurrency}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${data.activeTrip.title} — Budget & FX`}
        subtitle={fxSummaryLine}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            {isSea
              ? data.is73
                ? "73n Plan B Base"
                : "77n Carry-On Base"
              : `${totalNights}n Tour Base Budget`}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-stone-900">
            {formatEur(data.totals.effectiveBaseEur)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {isSea
              ? "77n audit base: €4,933.05 (€64.07/night)"
              : `${formatEur(perNightEur)}/night across ${totalNights} nights`}
          </p>
        </Card>

        <Card className="border-stone-900 p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Scenario-Adjusted Total
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-stone-900">
            {formatEur(data.totals.scenarioTotalEur)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {data.toggles.filter((t) => t.isEnabled).length} active modular toggles
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Actual Logged Spend
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {formatEur(data.totals.actualSpentEur)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {data.items.filter((i) => i.isPaid).length} of {data.items.length} items paid
          </p>
        </Card>

        {isSea ? (
          <Card className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              73-Night Zero-Ext Alt
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-stone-900">
              {formatEur(4781.26)}
            </p>
            <p className="mt-1 text-xs text-stone-500">Saves €151.79 vs 77n base (29d e-VOA)</p>
          </Card>
        ) : (
          <Card className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              Remaining Unpaid
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-stone-900">
              {formatEur(Math.max(0, data.totals.scenarioTotalEur - data.totals.actualSpentEur))}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Planned reserve: {formatEur(data.activePlan?.reserveEur ?? 0)}
            </p>
          </Card>
        )}
      </div>

      {/* Optional Combined Trip + Pre-Trip Gear Total Toggle */}
      <Card className="flex flex-col justify-between gap-3 border-stone-200 bg-stone-50/70 p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-900">
            <input
              type="checkbox"
              checked={includeGearSpend}
              onChange={(e) => setIncludeGearSpend(e.target.checked)}
              className="rounded border-stone-300"
            />
            <span>Include Pre-Trip One-Bag Gear Spend in Combined Grand Total</span>
          </label>
          <p className="text-[11px] text-stone-500">
            Non-destructive overlay: keeps audited 4-pillar trip math unchanged and excludes Airalo
            eSIM (€63.88) to prevent double-counting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {includeGearSpend ? (
            <>
              <div className="flex rounded-lg border border-stone-200 bg-white p-0.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setGearTierForCombined("BUDGET")}
                  className={`rounded-md px-2 py-0.5 font-medium ${
                    gearTierForCombined === "BUDGET" ? "bg-stone-900 text-white" : "text-stone-600"
                  }`}
                >
                  Budget ({formatEur(data.gearSummary.projectedSpendBudgetEur)})
                </button>
                <button
                  type="button"
                  onClick={() => setGearTierForCombined("MID_RANGE")}
                  className={`rounded-md px-2 py-0.5 font-medium ${
                    gearTierForCombined === "MID_RANGE"
                      ? "bg-stone-900 text-white"
                      : "text-stone-600"
                  }`}
                >
                  Mid ({formatEur(data.gearSummary.projectedSpendMidEur)})
                </button>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-stone-500">
                  Combined Grand Total
                </p>
                <p className="font-mono text-lg font-semibold text-stone-900">
                  {formatEur(
                    data.totals.scenarioTotalEur +
                      (gearTierForCombined === "MID_RANGE"
                        ? data.gearSummary.projectedSpendMidEur
                        : data.gearSummary.projectedSpendBudgetEur),
                  )}
                </p>
              </div>
            </>
          ) : (
            <span className="font-mono text-xs text-stone-500">
              Pre-trip gear remaining: {formatEur(data.gearSummary.remainingSpendBudgetEur)}
            </span>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-serif text-base font-medium text-stone-900">
          Modular Scenario Toggles (Instant Recalculation)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.toggles.map((t) => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors ${
                t.isEnabled ? "border-stone-900 bg-stone-50" : "border-stone-200 bg-white"
              }`}
            >
              <label className="flex flex-1 cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={t.isEnabled}
                  onChange={(e) => toggleScenario(t.id, e.target.checked)}
                  className="mt-0.5 rounded border-stone-300"
                />
                <div>
                  <p className="text-xs font-semibold text-stone-900">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">{t.description}</p>
                </div>
              </label>
              <div className="shrink-0 text-right">
                <span
                  className={`font-mono text-xs font-semibold ${
                    t.deltaEur < 0 ? "text-emerald-700" : "text-stone-900"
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
                      className="w-20 rounded border border-stone-200 px-1.5 py-0.5 text-right font-mono text-[10px]"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <form onSubmit={addExpense} className="flex flex-wrap items-center gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Log ad-hoc road expense (e.g., Batu Bolong surfboard rental)..."
            className="min-w-52 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Amount"
            className="w-24 rounded-xl border border-stone-200 px-2.5 py-1.5 font-mono text-xs"
          />
          <select
            value={newCurrency}
            onChange={(e) => setNewCurrency(e.target.value as SupportedCurrency)}
            className="rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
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
            className="rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs"
          >
            {pillars.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log ({newAmount ? formatEur(convertToEur(Number(newAmount), newCurrency)) : "€0.00"})
          </button>
        </form>
      </Card>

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
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-3">
                <h3 className="font-serif text-sm font-medium text-stone-900">
                  {PILLAR_LABELS[pillar]} ({formatEur(pillarPlanned)})
                </h3>
                <div className="font-mono text-xs text-stone-600">
                  Planned: <strong className="text-stone-900">{formatEur(pillarPlanned)}</strong> ·
                  Actual: <strong className="text-emerald-700">{formatEur(pillarActual)}</strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-100 text-[10px] uppercase tracking-wider text-stone-400">
                    <tr>
                      <th className="px-4 py-2">Paid</th>
                      <th className="px-4 py-2">Line Item</th>
                      <th className="px-4 py-2">Local Rate</th>
                      <th className="px-4 py-2 text-right">Planned EUR</th>
                      <th className="px-4 py-2 text-right">Actual Spend Logger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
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
                                  : "border-stone-300 bg-white"
                              }`}
                              aria-label={`Mark ${item.title} paid`}
                            >
                              {item.isPaid ? <Check className="h-3 w-3" /> : null}
                            </button>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2.5">
                              {pillar === "HEADLINE_ACTIVITIES" ? (
                                <Image
                                  src={withBasePath(
                                    getActivityMedia({
                                      title: item.title,
                                      category: "SIGHT",
                                      countryCode: item.countryCode,
                                    }).image,
                                  )}
                                  alt={item.title}
                                  width={96}
                                  height={72}
                                  className="hidden h-9 w-12 shrink-0 rounded-md border border-stone-200 object-cover sm:block"
                                />
                              ) : null}
                              <div className="flex flex-wrap items-center gap-1.5">
                                {item.countryCode ? (
                                  <CountryBadge countryCode={item.countryCode} />
                                ) : null}
                                <span className="font-medium text-stone-900">{item.title}</span>
                                <VerificationBadge status={item.verificationStatus} />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-stone-600 whitespace-nowrap">
                            {item.localPriceText}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-stone-900">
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
                                className="w-20 rounded-md border border-stone-200 px-1.5 py-1 text-right font-mono text-[11px]"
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
                                className="rounded-md border border-stone-200 px-1 py-1 font-mono text-[10px]"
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
                                className="rounded-md bg-stone-900 px-2 py-1 text-[10px] font-medium text-white"
                              >
                                Save
                              </button>
                              {item.isUserCreated ? (
                                <button
                                  type="button"
                                  onClick={() => deleteExpense(item.id)}
                                  className="p-1 text-stone-400 hover:text-rose-600"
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
