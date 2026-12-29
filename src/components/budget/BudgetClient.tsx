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
 * Budget & Scenario Tracker (`/budget`) displaying dynamic plan totals,
 * interactive Modular Scenario Toggles, Cash Still Needed, and local-currency expense logger.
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
        <Card className="border-l-4 border-l-amber-600 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            {isSea
              ? data.isCore94
                ? "94n Core Sweet Spot Base"
                : "100n Full Sweet Spot Base"
              : `${totalNights}n Tour Base Budget`}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(data.totals.effectiveBaseEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            {isSea
              ? "Lean €6,160 · Sweet Spot €7,500 · Upgraded €9,185"
              : `${formatEur(perNightEur)}/night across ${totalNights} nights`}
          </p>
        </Card>

        <Card className="border-l-4 border-l-stone-900 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Scenario-Adjusted Total
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(data.totals.scenarioTotalEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            {data.toggles.filter((t) => t.isEnabled).length} active modular toggles
          </p>
        </Card>

        <Card className="border-l-4 border-l-emerald-700 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Actual Logged Spend
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-800">
            {formatEur(data.totals.actualSpentEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            {data.items.filter((i) => i.isPaid).length} of {data.items.length} items paid
          </p>
        </Card>

        <Card className="border-l-4 border-l-rose-600 bg-amber-50/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-900">
            Cash Still Needed
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(data.totals.cashNeededScenarioEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-800">
            Base cash needed: {formatEur(data.totals.cashNeededBaseEur)} (subtracts paid items)
          </p>
        </Card>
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
          <p className="text-xs text-stone-600">
            Non-destructive overlay: keeps audited 4-pillar trip math unchanged and excludes Airalo
            eSIM (€63.88) to prevent double-counting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {includeGearSpend ? (
            <>
              <div className="flex rounded-lg border border-stone-200 bg-white p-0.5 font-mono text-xs">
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
                <p className="text-xs uppercase tracking-wider text-stone-600">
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
            <span className="font-mono text-xs text-stone-600">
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
                  <p className="mt-0.5 text-xs text-stone-600">{t.description}</p>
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
                      className="w-20 rounded border border-stone-200 px-1.5 py-0.5 text-right font-mono text-xs"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <form onSubmit={addExpense} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Log ad-hoc road expense (e.g., surfboard rental)..."
            className="min-h-[42px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm lg:min-w-52 lg:flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:col-span-1 lg:flex lg:items-center">
            <input
              type="number"
              step="0.01"
              min="0"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="Amount"
              className="min-h-[42px] w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm lg:w-28"
            />
            <select
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value as SupportedCurrency)}
              className="min-h-[42px] w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm lg:w-auto"
            >
              {(Object.keys(ECB_RATES_2026_12_04) as SupportedCurrency[]).map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
          <select
            value={newPillar}
            onChange={(e) => setNewPillar(e.target.value)}
            className="min-h-[42px] rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm"
          >
            {pillars.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" />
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

              {/* Mobile Stacked Expense Cards */}
              <div className="divide-y divide-stone-200 md:hidden">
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
                    <div key={`mob-${item.id}`} className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.countryCode ? <CountryBadge countryCode={item.countryCode} /> : null}
                            <VerificationBadge status={item.verificationStatus} hideWhenVerified />
                          </div>
                          <p className="text-sm font-semibold text-stone-950">{item.title}</p>
                          <p className="font-mono text-xs text-stone-600">{item.localPriceText}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm font-bold text-stone-950">
                            {formatEur(item.plannedEur)}
                          </p>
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
                            className={`mt-1 inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              item.isPaid
                                ? "border-emerald-800 bg-emerald-700 text-white"
                                : "border-stone-400 bg-white text-stone-900"
                            }`}
                          >
                            {item.isPaid ? <Check className="h-3.5 w-3.5" /> : null}
                            {item.isPaid ? "Paid" : "Mark Paid"}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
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
                          className="min-h-[40px] flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-right font-mono text-sm"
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
                          className="min-h-[40px] rounded-lg border border-stone-300 bg-white px-2 py-1.5 font-mono text-xs"
                        >
                          {(Object.keys(ECB_RATES_2026_12_04) as SupportedCurrency[]).map((cur) => (
                            <option key={cur} value={cur}>
                              {cur}
                            </option>
                          ))}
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
                          className="min-h-[40px] rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                        {item.isUserCreated ? (
                          <button
                            type="button"
                            onClick={() => deleteExpense(item.id)}
                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 text-stone-600 hover:text-rose-700"
                            aria-label="Delete expense"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-300 bg-stone-200/80 text-xs font-semibold uppercase tracking-wider text-stone-950">
                    <tr>
                      <th className="px-4 py-2.5">Paid</th>
                      <th className="px-4 py-2.5">Line Item</th>
                      <th className="px-4 py-2.5">Local Rate</th>
                      <th className="px-4 py-2.5 text-right">Planned EUR</th>
                      <th className="px-4 py-2.5 text-right">Actual Spend Logger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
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
                        <tr key={item.id} className="even:bg-stone-50/80">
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
                          <td className="px-4 py-2.5 font-mono text-xs text-stone-600 whitespace-nowrap">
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
                                className="w-20 rounded-md border border-stone-200 px-1.5 py-1 text-right font-mono text-xs"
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
                                className="rounded-md border border-stone-200 px-1 py-1 font-mono text-xs"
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
                                className="rounded-md bg-stone-900 px-2 py-1 text-xs font-medium text-white"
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
