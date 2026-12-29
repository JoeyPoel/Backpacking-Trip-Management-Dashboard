"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ExternalLink, ShieldAlert } from "lucide-react";
import {
  Card,
  CountryBadge,
  PageHeader,
  StatusPill,
  VerificationBadge,
} from "@/components/ui/Primitives";
import { getActivityMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import { getCountryTheme } from "@/lib/destination-media";
import { formatEur } from "@/lib/fx";
import type { getRisksData } from "@/server/services/domain";

type RisksData = Awaited<ReturnType<typeof getRisksData>>;

/**
 * Risks, Closures & Plan B Center (`/risks`) with country-colored visa guardrails and Plan B matrix.
 */
export function RisksClient({ data }: { data: RisksData }) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filteredRisks = data.risks.filter((r) => {
    if (categoryFilter !== "ALL" && r.category !== categoryFilter) return false;
    if (severityFilter !== "ALL" && r.severity !== severityFilter) return false;
    return true;
  });

  async function updateRisk(id: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/risks/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to update risk:", error);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risks, Closures & Plan B Center"
        subtitle="Visa day-count guardrails, 2027 holiday/closure collisions, volcano/wildfire contingencies, and legal/ATM traps."
      />

      {/* Visa & Day-Count Guardrail Widget */}
      <Card className="p-5">
        <h2 className="font-serif text-lg font-medium text-stone-900">
          Visa &amp; Inclusive Calendar Day Guardrail (Arrival Day = Day 1)
        </h2>
        <p className="mt-0.5 text-xs text-stone-500">
          All {new Set(data.stages.map((s) => s.countryCode)).size} countries enforce 6-month passport validity (expires &gt; Apr 2028) + online arrival cards/e-visas prior to entry.
        </p>

        <div className="mt-4 space-y-3">
          {data.stages.map((st) => {
            const theme = getCountryTheme(st.countryCode);
            const pct77 = Math.min(100, Math.round((st.inclusiveCalendarDays / st.visaLimitDays) * 100));
            const margin77 = st.visaLimitDays - st.inclusiveCalendarDays;
            return (
              <div key={st.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <CountryBadge countryCode={st.countryCode} showName />
                    <span className="text-stone-500">({st.visaType})</span>
                  </div>
                  <span className="font-mono font-medium text-emerald-700">
                    {st.inclusiveCalendarDays} / {st.visaLimitDays}d (+{margin77}d margin)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full"
                    style={{ width: `${pct77}%`, backgroundColor: theme.barHex }}
                  />
                </div>
              </div>
            );
          })}

          <div className="space-y-1 border-t border-stone-100 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-stone-900">Indonesia (Max-Flexibility Bottleneck)</span>{" "}
                <span className="text-stone-500">(30d e-VOA + 1 Bali extension = 60d · or 60d C1 Visit Visa)</span>
              </div>
              <span className="font-mono font-medium text-amber-700">
                35n core / 41n w/ Flores (+19–25d margin after ext.)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div className="h-full bg-amber-500" style={{ width: "68%" }} />
            </div>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Risk Categories</option>
          <option value="VISA_BORDER">Visa &amp; Border</option>
          <option value="SECURITY_ADVISORY">Security Advisory</option>
          <option value="VOLCANO_WILDFIRE">Volcano &amp; Wildfire</option>
          <option value="WEATHER_SEASONAL">Weather &amp; Seasonal</option>
          <option value="HOLIDAY_CLOSURE">Holiday &amp; Closure</option>
          <option value="INSURANCE_LEGAL">Insurance &amp; Legal</option>
          <option value="MONEY_LOGISTICS">Money &amp; Logistics</option>
          <option value="HEALTH">Health</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs"
        >
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">CRITICAL</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
        </select>
      </div>

      {/* Risk Cards */}
      <div className="space-y-3">
        {filteredRisks.map((risk) => {
          const noteVal = noteDrafts[risk.id] ?? risk.notes ?? "";
          return (
            <Card key={risk.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <Image
                    src={withBasePath(
                      getActivityMedia({
                        title: `${risk.title} ${risk.affectedStops}`,
                        category: "ADMIN",
                        countryCode: risk.countryCode,
                      }).image,
                    )}
                    alt={risk.title}
                    width={128}
                    height={96}
                    className="hidden h-12 w-16 shrink-0 rounded-lg border border-stone-200 object-cover sm:block"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-stone-700" />
                      <span className="font-mono text-[11px] font-medium text-stone-500">
                        {risk.category.replace(/_/g, " ")}
                      </span>
                      {risk.countryCode ? <CountryBadge countryCode={risk.countryCode} /> : null}
                      <StatusPill value={risk.severity} />
                      <StatusPill value={risk.status} />
                      <VerificationBadge status={risk.verificationStatus} />
                    </div>
                    <h3 className="font-serif text-base font-medium text-stone-900">{risk.title}</h3>
                    <p className="font-mono text-[11px] text-stone-500">
                      {risk.affectedDates} · {risk.affectedStops}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {risk.planBDeltaEur !== 0 ? (
                    <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                      Plan B: +{formatEur(risk.planBDeltaEur)}
                    </span>
                  ) : null}
                  <select
                    value={risk.status}
                    onChange={(e) => updateRisk(risk.id, { status: e.target.value })}
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="MONITORING">MONITORING</option>
                    <option value="MITIGATED">MITIGATED</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 text-xs lg:grid-cols-3">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    Verified Rule / Hazard
                  </p>
                  <p className="mt-1 leading-relaxed text-stone-700">{risk.verifiedRule}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                    Built-In Mitigation
                  </p>
                  <p className="mt-1 leading-relaxed text-stone-800">{risk.builtInMitigation}</p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-800">
                    Executable Plan B
                  </p>
                  <p className="mt-1 leading-relaxed text-stone-800">{risk.planBAction}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                <div className="flex flex-1 items-center gap-2">
                  <input
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [risk.id]: e.target.value }))
                    }
                    placeholder="Personal verification log / note..."
                    className="min-w-52 flex-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => updateRisk(risk.id, { notes: noteVal || null })}
                    className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Save Note
                  </button>
                </div>
                {risk.liveCheckUrl ? (
                  <a
                    href={risk.liveCheckUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Live Check URL <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
