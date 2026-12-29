"use client";

import { Laptop } from "lucide-react";
import { Card } from "@/components/ui/Primitives";
import { formatEur } from "@/lib/fx";
import { BAG_CAPACITY_LITERS, type GearTelemetry } from "@/lib/gear";

/**
 * Live 40L volume gauge, airline weight-limit bar (7.0 / 9.5 / 10.0 kg), laptop toggle,
 * and Budget vs. Mid-Range shopping cost strip for `/gear`.
 */
export function GearTelemetryHeader({
  telemetry,
  includeLaptop,
  pricingTier,
  onToggleLaptop,
  onChangePricingTier,
}: {
  telemetry: GearTelemetry;
  includeLaptop: boolean;
  pricingTier: "BUDGET" | "MID_RANGE";
  onToggleLaptop: (checked: boolean) => void;
  onChangePricingTier: (tier: "BUDGET" | "MID_RANGE") => void;
}) {
  const volumePct = Math.min(100, (telemetry.inBagVolumeLiters / BAG_CAPACITY_LITERS) * 100);
  const weightScaleMaxKg = 12.0;
  const weightPct = Math.min(100, (telemetry.inBagWeightKg / weightScaleMaxKg) * 100);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
            In-Bag Volume (40L Max)
          </span>
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
              telemetry.volumeState === "OVER"
                ? "bg-rose-100 text-rose-800"
                : telemetry.volumeState === "WARN"
                  ? "bg-amber-100 text-amber-900"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {telemetry.spareVolumeLiters >= 0
              ? `${telemetry.spareVolumeLiters.toFixed(1)} L spare`
              : `${Math.abs(telemetry.spareVolumeLiters).toFixed(1)} L OVER`}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums text-stone-900">
            {telemetry.inBagVolumeLiters.toFixed(1)}
          </span>
          <span className="font-mono text-xs text-stone-600">/ 40.0 L</span>
        </div>
        <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            style={{ width: `${volumePct}%` }}
            className={`h-full rounded-full transition-all ${
              telemetry.volumeState === "OVER"
                ? "bg-rose-600"
                : telemetry.volumeState === "WARN"
                  ? "bg-amber-500"
                  : "bg-emerald-600"
            }`}
          />
          <span
            title="36 L warning threshold"
            style={{ left: "90%" }}
            className="absolute inset-y-0 w-px bg-stone-400"
          />
        </div>
        <p className="mt-2 text-xs text-stone-600">
          Excludes {telemetry.wornVolumeLiters.toFixed(1)} L worn on transit (trail runners + long
          pants).
        </p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
            In-Bag Weight Gauge
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs font-medium text-stone-700 hover:bg-stone-100">
            <input
              type="checkbox"
              checked={includeLaptop}
              onChange={(e) => onToggleLaptop(e.target.checked)}
              className="rounded border-stone-300"
            />
            <Laptop className="h-3 w-3" />
            <span>Laptop (+1.65 kg / +2.5 L)</span>
          </label>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums text-stone-900">
            {telemetry.inBagWeightKg.toFixed(2)} kg
          </span>
          <span className="font-mono text-xs text-stone-600">
            ({telemetry.inBagWeightGrams.toLocaleString()} g)
          </span>
        </div>

        <div className="relative mt-2.5 h-2.5 w-full rounded-full bg-stone-100">
          <div
            style={{ width: `${weightPct}%` }}
            className={`h-full rounded-full transition-all ${
              telemetry.exceedsScootLimit
                ? "bg-rose-600"
                : telemetry.exceedsTargetRange
                  ? "bg-amber-500"
                  : "bg-stone-900"
            }`}
          />
          {[
            { kg: 7.0, label: "7.0 kg AirAsia cabin" },
            { kg: 9.5, label: "9.5 kg Target max (+€37 checked trigger)" },
            { kg: 10.0, label: "10.0 kg Scoot / Firefly limit" },
          ].map((marker) => (
            <span
              key={marker.kg}
              title={marker.label}
              style={{ left: `${(marker.kg / weightScaleMaxKg) * 100}%` }}
              className="absolute -bottom-0.5 -top-0.5 w-0.5 bg-stone-500/80"
            />
          ))}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
          <span className={telemetry.exceedsAirAsiaCabin ? "text-amber-800" : "text-emerald-700"}>
            7.0 kg AirAsia {telemetry.exceedsAirAsiaCabin ? "(over cabin)" : "(OK)"}
          </span>
          <span
            className={
              telemetry.exceedsTargetRange ? "font-semibold text-rose-700" : "text-stone-600"
            }
          >
            8.5–9.5 kg Target
            {telemetry.exceedsTargetRange ? " (+€37 LCC checked-bag trigger)" : ""}
          </span>
          <span
            className={
              telemetry.exceedsScootLimit ? "font-semibold text-rose-700" : "text-emerald-700"
            }
          >
            10.0 kg Scoot/Firefly {telemetry.exceedsScootLimit ? "(OVER)" : "(OK)"}
          </span>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
            Gear Shopping Cost
          </span>
          <div className="flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => onChangePricingTier("BUDGET")}
              className={`rounded-md px-2 py-0.5 font-medium ${
                pricingTier === "BUDGET" ? "bg-stone-900 text-white" : "text-stone-600"
              }`}
            >
              Budget
            </button>
            <button
              type="button"
              onClick={() => onChangePricingTier("MID_RANGE")}
              className={`rounded-md px-2 py-0.5 font-medium ${
                pricingTier === "MID_RANGE" ? "bg-stone-900 text-white" : "text-stone-600"
              }`}
            >
              Mid-Range
            </button>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <div>
            <p className="text-xs text-stone-600">Still to Buy</p>
            <p className="font-mono text-base font-semibold text-amber-800">
              {formatEur(telemetry.stillToBuyEur)}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-600">Owned Saved</p>
            <p className="font-mono text-base font-semibold text-emerald-700">
              {formatEur(telemetry.alreadyOwnedSavingsEur)}
            </p>
          </div>
          <div>
            <p className="text-xs text-stone-600">Actual Paid</p>
            <p className="font-mono text-base font-semibold text-stone-900">
              {formatEur(telemetry.actualPaidEur)}
            </p>
          </div>
        </div>

        <p className="mt-2 text-xs text-stone-600">
          Packed {telemetry.packedCount}/{telemetry.totalCount} · Airalo eSIM (€63.88) excluded so
          it never double-counts.
        </p>
      </Card>
    </div>
  );
}
