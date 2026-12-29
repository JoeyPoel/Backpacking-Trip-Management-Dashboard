"use client";

import { useEffect, useState } from "react";
import { Check, WifiOff, X } from "lucide-react";
import {
  CURRENCY_LABELS,
  convertToEur,
  formatEur,
  type SupportedCurrency,
} from "@/lib/fx";

const CATEGORIES = [
  { id: "DAILY_LIVING_ATM", label: "Food / Drink" },
  { id: "DAILY_LIVING_ATM_BED", label: "Hostel / Bed" },
  { id: "INTRA_ASIA_TRANSPORT", label: "Transit / Taxi" },
  { id: "HEADLINE_ACTIVITIES", label: "Activity / Ticket" },
] as const;

const CURRENCIES: readonly SupportedCurrency[] = [
  "THB",
  "SGD",
  "IDR",
  "USD",
  "VND",
  "LAK",
  "MYR",
  "EUR",
  "GBP",
];

/**
 * Bottom-sheet mobile quick expense logger pre-selected to the current country's currency
 * with instant EUR preview and offline outbox support.
 */
export function QuickExpenseSheet({
  isOpen,
  defaultCurrency,
  countryCode,
  isOffline,
  onClose,
  onSubmitExpense,
}: {
  isOpen: boolean;
  defaultCurrency: SupportedCurrency;
  countryCode: string;
  isOffline: boolean;
  onClose: () => void;
  onSubmitExpense: (payload: {
    title: string;
    pillar: "PRE_TRIP_FIXED" | "INTRA_ASIA_TRANSPORT" | "HEADLINE_ACTIVITIES" | "DAILY_LIVING_ATM";
    localAmount: number;
    localCurrency: SupportedCurrency;
    countryCode: string;
    isPaid: boolean;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<SupportedCurrency>(defaultCurrency);
  const [categoryId, setCategoryId] = useState<string>("DAILY_LIVING_ATM");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrency(defaultCurrency);
    }
  }, [isOpen, defaultCurrency]);

  if (!isOpen) return null;

  const numericAmount = Number.parseFloat(amount) || 0;
  const eurPreview = convertToEur(numericAmount, currency);

  async function handleSave(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (numericAmount <= 0) return;
    setIsSaving(true);
    const chosen = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0];
    const pillar: "PRE_TRIP_FIXED" | "INTRA_ASIA_TRANSPORT" | "HEADLINE_ACTIVITIES" | "DAILY_LIVING_ATM" =
      chosen.id === "DAILY_LIVING_ATM_BED" ? "DAILY_LIVING_ATM" : chosen.id;

    try {
      await onSubmitExpense({
        title: title.trim() || `${chosen.label} (${countryCode})`,
        pillar,
        localAmount: numericAmount,
        localCurrency: currency,
        countryCode,
        isPaid: true,
      });
      setTitle("");
      setAmount("");
      onClose();
    } finally {
      setIsSaving(false);
    }
  }

  const quickPresets: number[] =
    currency === "IDR" || currency === "VND" || currency === "LAK"
      ? [50000, 100000, 200000, 500000]
      : currency === "THB"
        ? [100, 300, 500, 1000]
        : [5, 15, 30, 50];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-stone-300 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-stone-950">Quick Log Expense</h2>
            {isOffline ? (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <WifiOff className="h-3.5 w-3.5" /> Offline — saved to sync queue
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100"
            aria-label="Close expense sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  categoryId === cat.id
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-stone-50 text-stone-800 hover:bg-stone-100"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-stone-700">Amount</span>
              <input
                autoFocus
                required
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="h-12 w-full rounded-xl border border-stone-300 px-3 font-mono text-lg font-bold text-stone-950 focus:border-stone-900 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-stone-700">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="h-12 w-full rounded-xl border border-stone-300 bg-white px-2 font-mono text-sm font-semibold text-stone-950 focus:border-stone-900 focus:outline-none"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {CURRENCY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-stone-800 hover:bg-stone-200"
                >
                  {preset >= 1000 ? `${preset / 1000}k` : preset}
                </button>
              ))}
            </div>
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-sm font-bold text-emerald-900">
              ≈ {formatEur(eurPreview)}
            </span>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-stone-700">
              Note (optional)
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Grab to pier, Pad Thai, Ferry ticket"
              className="h-11 w-full rounded-xl border border-stone-300 px-3 text-sm text-stone-950 focus:border-stone-900 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving || numericAmount <= 0}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-stone-900 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {isSaving ? "Saving..." : isOffline ? "Queue Expense Offline" : "Log Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
