"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Mountain,
  Plane,
  Sun,
} from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import { cn } from "@/lib/utils";

type WeatherRainLevelType =
  | "ALMOST_NONE"
  | "VERY_LOW"
  | "LOW_MED"
  | "MEDIUM"
  | "MED_HIGH"
  | "HIGH"
  | "STORM_RISK";

interface WeatherSegmentRow {
  id: string;
  slug: string;
  orderIndex: number;
  regionLabel: string;
  dateRangeLabel: string;
  countryCode: string | null;
  tempLowC: number;
  tempHighC: number;
  dawnNote: string | null;
  sunHoursText: string;
  rainLevel: WeatherRainLevelType;
  rainSummary: string;
  isCheckpoint: boolean;
  checkpointAction: string | null;
}

interface WeatherDataProp {
  activeTrip: { id: string; title: string; slug: string };
  segments: WeatherSegmentRow[];
  checkpoints: WeatherSegmentRow[];
  summary: {
    totalSegments: number;
    drySegments: number;
    highRainSegments: number;
    checkpointCount: number;
    minTempC: number;
    maxTempC: number;
    stormWindow: string | null;
  };
}

const RAIN_META: Record<
  WeatherRainLevelType,
  { label: string; className: string; barHex: string; borderHex: string }
> = {
  ALMOST_NONE: {
    label: "Almost None",
    className: "border-amber-700 bg-amber-600 text-white",
    barHex: "#D97706",
    borderHex: "#D97706",
  },
  VERY_LOW: {
    label: "Very Low",
    className: "border-amber-600 bg-amber-400 text-stone-950",
    barHex: "#D97706",
    borderHex: "#D97706",
  },
  LOW_MED: {
    label: "Low–Med",
    className: "border-sky-700 bg-sky-600 text-white",
    barHex: "#0284C7",
    borderHex: "#0284C7",
  },
  MEDIUM: {
    label: "Medium",
    className: "border-sky-800 bg-sky-700 text-white",
    barHex: "#0284C7",
    borderHex: "#0284C7",
  },
  MED_HIGH: {
    label: "Med–High",
    className: "border-indigo-800 bg-indigo-700 text-white",
    barHex: "#4338CA",
    borderHex: "#4338CA",
  },
  HIGH: {
    label: "High Rain",
    className: "border-blue-900 bg-blue-700 text-white",
    barHex: "#1D4ED8",
    borderHex: "#1D4ED8",
  },
  STORM_RISK: {
    label: "Storm Risk",
    className: "border-rose-800 bg-rose-600 text-white",
    barHex: "#E11D48",
    borderHex: "#E11D48",
  },
};

function RainIcon({ level }: { level: WeatherRainLevelType }) {
  if (level === "ALMOST_NONE" || level === "VERY_LOW") {
    return <Sun className="h-4 w-4 text-amber-500" />;
  }
  if (level === "STORM_RISK") {
    return <CloudLightning className="h-4 w-4 text-rose-600" />;
  }
  if (level === "HIGH" || level === "MED_HIGH") {
    return <CloudRain className="h-4 w-4 text-blue-600" />;
  }
  return <CloudSun className="h-4 w-4 text-sky-500" />;
}

/**
 * Route weather timeline showing historical monthly averages, volcano dawn cold alerts,
 * and the Central Vietnam storm checkpoint (`DLI → HAN` bypass trigger).
 */
export function WeatherClient({ data }: { data: WeatherDataProp }) {
  const [filterMode, setFilterMode] = useState<"ALL" | "DRY" | "RAIN" | "COLD">("ALL");

  const filtered = data.segments.filter((s) => {
    if (filterMode === "DRY") {
      return s.rainLevel === "ALMOST_NONE" || s.rainLevel === "VERY_LOW";
    }
    if (filterMode === "RAIN") {
      return s.rainLevel === "HIGH" || s.rainLevel === "STORM_RISK" || s.rainLevel === "MED_HIGH";
    }
    if (filterMode === "COLD") {
      return Boolean(s.dawnNote) || s.tempLowC <= 18;
    }
    return true;
  });

  const scaleMax = 36;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Route Weather Forecast"
        subtitle="Historical monthly averages along the 100-night corridor — ground-truth seasonal expectations, volcano cold alerts, and storm checkpoints."
        actions={
          <Link
            href="/flights"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
          >
            <Plane className="h-3.5 w-3.5" />
            DLI → HAN Bypass
          </Link>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Route Windows
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-stone-950">
            {data.summary.totalSegments}
          </p>
          <p className="mt-1 text-xs text-stone-600">Jul 6 – Oct 14, 2027</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Peak Dry Windows
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-amber-700">
            {data.segments.filter((s) => s.rainLevel === "ALMOST_NONE" || s.rainLevel === "VERY_LOW").length}
          </p>
          <p className="mt-1 text-xs text-stone-600">Java, Bali, Lombok, Komodo, Flores</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Wet / Storm Risk
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-blue-700">
            {data.summary.highRainSegments}
          </p>
          <p className="mt-1 text-xs text-stone-600">Pack rain jacket &amp; dry bag</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Temp Range
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-stone-950">
            {data.summary.minTempC}–{data.summary.maxTempC}°C
          </p>
          <p className="mt-1 text-xs text-stone-600">0–8°C on Rinjani dawn summit</p>
        </Card>
      </div>

      {/* Highlighted Storm Checkpoint Banner */}
      {data.checkpoints.map((cp) => (
        <Card
          key={cp.id}
          className="border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50/60 p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-wide text-rose-800">
                    Active Weather Checkpoint
                  </span>
                  <span className="font-mono text-xs text-stone-600">{cp.dateRangeLabel}</span>
                </div>
                <h2 className="mt-1.5 font-serif text-lg font-medium text-stone-900">
                  {cp.regionLabel}
                </h2>
                <p className="mt-1 text-sm text-stone-700">
                  {cp.checkpointAction ?? cp.rainSummary}
                </p>
              </div>
            </div>
            <Link
              href="/risks"
              className="inline-flex shrink-0 items-center rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              View Plan B
            </Link>
          </div>
        </Card>
      ))}

      {/* Filter Pills */}
      <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        {(
          [
            ["ALL", `All Segments (${data.segments.length})`],
            ["DRY", "Peak Dry Season"],
            ["RAIN", "Rain / Storm Focus"],
            ["COLD", "Cool Nights / Dawn Summits"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterMode(key)}
            className={cn(
              "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
              filterMode === key
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Weather Segments Timeline */}
      <div className="space-y-3">
        {filtered.map((seg) => {
          const meta = RAIN_META[seg.rainLevel];
          const lowPct = Math.max(0, (seg.tempLowC / scaleMax) * 100);
          const spanPct = Math.max(8, ((seg.tempHighC - seg.tempLowC) / scaleMax) * 100);

          return (
            <Card
              key={seg.id}
              style={{ borderLeftColor: meta.borderHex }}
              className={cn(
                "border-l-4 p-5 sm:p-6",
                seg.isCheckpoint && "ring-2 ring-rose-500/30",
              )}
            >
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
                {/* Region & Dates */}
                <div className="lg:col-span-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <RainIcon level={seg.rainLevel} />
                    {seg.countryCode ? <CountryBadge countryCode={seg.countryCode} /> : null}
                    <span className="font-mono text-xs font-medium text-stone-600">
                      {seg.dateRangeLabel}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-stone-950">
                    {seg.regionLabel}
                  </h3>
                  {seg.dawnNote ? (
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-medium text-sky-900">
                      <Mountain className="h-3.5 w-3.5" />
                      {seg.dawnNote}
                    </span>
                  ) : null}
                </div>

                {/* Visual Temperature Bar */}
                <div className="lg:col-span-4">
                  <div className="flex items-center justify-between font-mono text-xs text-stone-700">
                    <span>{seg.tempLowC}°C</span>
                    <span className="text-xs text-stone-600">{seg.sunHoursText}</span>
                    <span className="font-semibold text-stone-950">{seg.tempHighC}°C</span>
                  </div>
                  <div className="relative mt-2 h-3.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      style={{
                        left: `${lowPct}%`,
                        width: `${spanPct}%`,
                        backgroundColor: meta.barHex,
                      }}
                      className="absolute inset-y-0 rounded-full opacity-90"
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-xs text-stone-600">
                    <span>0°C</span>
                    <span>18°C</span>
                    <span>36°C</span>
                  </div>
                </div>

                {/* Rain Expectation */}
                <div className="lg:col-span-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold",
                        meta.className,
                      )}
                    >
                      {meta.label}
                    </span>
                    {seg.isCheckpoint ? (
                      <span className="rounded-md bg-rose-600 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                        CHECK RADAR
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-stone-700">
                    {seg.rainSummary}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-stone-600">
        Source: Historical monthly averages from the Southeast Asia 2027 Solo Master Trip Plan (Section 4). Live typhoon/storm radar should be checked from Da Lat (Sep 11–13) before boarding the overnight sleeper bus to Hoi An.
      </p>
    </div>
  );
}
