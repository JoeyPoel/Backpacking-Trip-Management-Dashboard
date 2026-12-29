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
  { label: string; className: string; barHex: string }
> = {
  ALMOST_NONE: {
    label: "Almost None",
    className: "border-amber-200 bg-amber-50 text-amber-800",
    barHex: "#F59E0B",
  },
  VERY_LOW: {
    label: "Very Low",
    className: "border-amber-200 bg-amber-50/70 text-amber-800",
    barHex: "#FBBF24",
  },
  LOW_MED: {
    label: "Low–Med",
    className: "border-sky-200 bg-sky-50 text-sky-700",
    barHex: "#38BDF8",
  },
  MEDIUM: {
    label: "Medium",
    className: "border-sky-200 bg-sky-50 text-sky-800",
    barHex: "#0EA5E9",
  },
  MED_HIGH: {
    label: "Med–High",
    className: "border-indigo-200 bg-indigo-50 text-indigo-700",
    barHex: "#6366F1",
  },
  HIGH: {
    label: "High Rain",
    className: "border-blue-200 bg-blue-50 text-blue-800",
    barHex: "#2563EB",
  },
  STORM_RISK: {
    label: "Storm Risk",
    className: "border-rose-200 bg-rose-50 text-rose-800",
    barHex: "#E11D48",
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Route Windows
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-stone-900">
            {data.summary.totalSegments}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">Jul 6 – Oct 14, 2027</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Peak Dry Windows
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-600">
            {data.segments.filter((s) => s.rainLevel === "ALMOST_NONE" || s.rainLevel === "VERY_LOW").length}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">Java, Bali, Lombok, Komodo, Flores</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Wet / Storm Risk
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-blue-600">
            {data.summary.highRainSegments}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">Pack rain jacket &amp; dry bag</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
            Temp Range
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-stone-900">
            {data.summary.minTempC}–{data.summary.maxTempC}°C
          </p>
          <p className="mt-0.5 text-xs text-stone-500">0–8°C on Rinjani dawn summit</p>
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
                  <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-rose-800">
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
      <div className="flex flex-wrap items-center gap-2">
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
              "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
              filterMode === key
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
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
              className={cn(
                "p-4 sm:p-5",
                seg.isCheckpoint && "border-rose-300 ring-1 ring-rose-100",
              )}
            >
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                {/* Region & Dates */}
                <div className="lg:col-span-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <RainIcon level={seg.rainLevel} />
                    {seg.countryCode ? <CountryBadge countryCode={seg.countryCode} /> : null}
                    <span className="font-mono text-[11px] font-medium text-stone-500">
                      {seg.dateRangeLabel}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-base font-medium text-stone-900">
                    {seg.regionLabel}
                  </h3>
                  {seg.dawnNote ? (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-800">
                      <Mountain className="h-3 w-3" />
                      {seg.dawnNote}
                    </span>
                  ) : null}
                </div>

                {/* Visual Temperature Bar */}
                <div className="lg:col-span-4">
                  <div className="flex items-center justify-between font-mono text-xs text-stone-600">
                    <span>{seg.tempLowC}°C</span>
                    <span className="text-[11px] text-stone-500">{seg.sunHoursText}</span>
                    <span className="font-semibold text-stone-900">{seg.tempHighC}°C</span>
                  </div>
                  <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      style={{
                        left: `${lowPct}%`,
                        width: `${spanPct}%`,
                        backgroundColor: meta.barHex,
                      }}
                      className="absolute inset-y-0 rounded-full opacity-85"
                    />
                  </div>
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-stone-400">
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
                        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                        meta.className,
                      )}
                    >
                      {meta.label}
                    </span>
                    {seg.isCheckpoint ? (
                      <span className="rounded-md bg-rose-600 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                        CHECK RADAR
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    {seg.rainSummary}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-stone-500">
        Source: Historical monthly averages from the Southeast Asia 2027 Solo Master Trip Plan (Section 4). Live typhoon/storm radar should be checked from Da Lat (Sep 11–13) before boarding the overnight sleeper bus to Hoi An.
      </p>
    </div>
  );
}
