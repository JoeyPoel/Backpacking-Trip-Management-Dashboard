"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, Luggage, Plane, Train } from "lucide-react";
import { Card, PageHeader, StatusPill, VerificationBadge } from "@/components/ui/Primitives";
import { formatEur } from "@/lib/fx";
import type { getFlightsAndTransitData } from "@/server/services/flights";

type FlightsData = Awaited<ReturnType<typeof getFlightsAndTransitData>>;

/**
 * Flights & Transit Hub (`/flights`) presenting the Intercontinental Strategy Matrix,
 * 4 Required Regional Hops, Optional TH→MY Bypass cards, Airline Fine-Print/Baggage Traps,
 * and the Ground & Marine Transit Chain with inline status/PNR persistence.
 */
export function FlightsClient({ data }: { data: FlightsData }) {
  const router = useRouter();
  const [savingFlightId, setSavingFlightId] = useState<string | null>(null);
  const [savingTransitId, setSavingTransitId] = useState<string | null>(null);

  const [flightDrafts, setFlightDrafts] = useState<
    Record<string, { bookingStatus: string; pnrCode: string; bookedPriceEur: string }>
  >({});
  const [transitDrafts, setTransitDrafts] = useState<
    Record<string, { bookingStatus: string; pnrCode: string }>
  >({});

  const icOptions = data.flights.filter((f) => f.scope === "INTERCONTINENTAL_OPTION");
  const regionalCore = data.flights.filter((f) => f.scope === "REGIONAL_CORE");
  const bypassOptions = data.flights.filter((f) => f.scope === "BYPASS_OPTION");

  function getFlightDraft(f: FlightsData["flights"][number]) {
    return (
      flightDrafts[f.id] ?? {
        bookingStatus: f.bookingStatus,
        pnrCode: f.pnrCode ?? "",
        bookedPriceEur: f.bookedPriceEur != null ? String(f.bookedPriceEur) : "",
      }
    );
  }

  function getTransitDraft(t: FlightsData["transitLegs"][number]) {
    return (
      transitDrafts[t.id] ?? {
        bookingStatus: t.bookingStatus,
        pnrCode: t.pnrCode ?? "",
      }
    );
  }

  async function saveFlight(f: FlightsData["flights"][number]): Promise<void> {
    setSavingFlightId(f.id);
    const d = getFlightDraft(f);
    try {
      const res = await fetch(`/api/flights/${f.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingStatus: d.bookingStatus,
          pnrCode: d.pnrCode || null,
          bookedPriceEur: d.bookedPriceEur ? Number(d.bookedPriceEur) : null,
        }),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to save flight:", error);
    } finally {
      setSavingFlightId(null);
    }
  }

  async function saveTransit(t: FlightsData["transitLegs"][number]): Promise<void> {
    setSavingTransitId(t.id);
    const d = getTransitDraft(t);
    try {
      const res = await fetch(`/api/transit/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingStatus: d.bookingStatus,
          pnrCode: d.pnrCode || null,
        }),
      });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to save transit leg:", error);
    } finally {
      setSavingTransitId(null);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Flights & Transit Hub"
        subtitle="Dec 2026 intercontinental benchmarks, 4 mandatory regional hops, baggage traps, and all 18 ground & marine connections."
      />

      {/* Section A: Intercontinental Strategy Matrix */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-900">
            Section A — Intercontinental Strategy Matrix (NL Regio Noord Jul 10 · NRW Jul 19 Edge)
          </h2>
          <span className="font-mono text-[11px] text-zinc-500">
            Lock Jan 11 – Feb 28, 2027 · Mon Jul 5 out / Tue Sep 21 back
          </span>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Architecture</th>
                  <th className="px-4 py-3">Routing & Benchmark</th>
                  <th className="px-4 py-3">Target w/ Bag</th>
                  <th className="px-4 py-3">Status & PNR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {icOptions.map((opt) => {
                  const d = getFlightDraft(opt);
                  return (
                    <tr key={opt.id} className={opt.isRecommended ? "bg-emerald-50/30" : ""}>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-zinc-900">{opt.title}</span>
                          {opt.isRecommended ? (
                            <StatusPill value="BOOKED" label="Recommended" />
                          ) : null}
                          <VerificationBadge status={opt.verificationStatus} />
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-600">{opt.airline}</p>
                        {opt.transitRiskNote ? (
                          <p className="mt-1 text-[11px] text-amber-800">{opt.transitRiskNote}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <p className="font-mono text-[11px] text-zinc-800">{opt.targetTimeWindow}</p>
                        <p className="mt-1 text-[11px] text-zinc-600">{opt.benchmarkPriceNote}</p>
                        <p className="mt-1 text-[11px] text-zinc-500">Window: {opt.bookingWindow}</p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono font-semibold text-zinc-900">
                        {formatEur(opt.targetBudgetEur)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col gap-1.5">
                          <select
                            value={d.bookingStatus}
                            onChange={(e) =>
                              setFlightDrafts((prev) => ({
                                ...prev,
                                [opt.id]: { ...d, bookingStatus: e.target.value },
                              }))
                            }
                            className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                          >
                            <option value="RESEARCHING">RESEARCHING</option>
                            <option value="ALERT_SET">ALERT_SET</option>
                            <option value="TARGET_LOCKED">TARGET_LOCKED</option>
                            <option value="BOOKED">BOOKED</option>
                            <option value="SKIPPED">SKIPPED</option>
                          </select>
                          <div className="flex items-center gap-1">
                            <input
                              value={d.pnrCode}
                              onChange={(e) =>
                                setFlightDrafts((prev) => ({
                                  ...prev,
                                  [opt.id]: { ...d, pnrCode: e.target.value },
                                }))
                              }
                              placeholder="PNR"
                              className="w-20 rounded border border-zinc-200 px-1.5 py-1 font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              disabled={savingFlightId === opt.id}
                              onClick={() => saveFlight(opt)}
                              className="rounded bg-zinc-900 px-2 py-1 text-[11px] text-white"
                            >
                              Save
                            </button>
                            {opt.bookingUrl ? (
                              <a
                                href={opt.bookingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded border border-zinc-200 p-1 text-zinc-500 hover:text-zinc-900"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Section B: 4 Required Regional Flights + Bypass Options */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          Section B — 4 Required Regional Flights & Optional TH→MY Bypass
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {regionalCore.map((fl) => {
            const d = getFlightDraft(fl);
            return (
              <Card key={fl.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Plane className="h-4 w-4 text-blue-600" />
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {fl.originIata} → {fl.destinationIata}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">{fl.targetDate}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-zinc-900">{fl.title}</h3>
                    <p className="text-xs text-zinc-600">
                      {fl.airline} {fl.flightNumber ? `· ${fl.flightNumber}` : ""}
                    </p>
                  </div>
                  <VerificationBadge status={fl.verificationStatus} />
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  <p className="font-mono text-[11px] text-zinc-800">{fl.targetTimeWindow}</p>
                  <p className="text-zinc-600">
                    <strong>Benchmark:</strong> {fl.benchmarkPriceNote} (budget {formatEur(fl.targetBudgetEur)})
                  </p>
                  <p className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-900">
                    <strong>Baggage:</strong> {fl.baggageRule}
                  </p>
                  {fl.baggageTrapWarning ? (
                    <p className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-900">
                      {fl.baggageTrapWarning}
                    </p>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
                  <select
                    value={d.bookingStatus}
                    onChange={(e) =>
                      setFlightDrafts((prev) => ({
                        ...prev,
                        [fl.id]: { ...d, bookingStatus: e.target.value },
                      }))
                    }
                    className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs"
                  >
                    <option value="RESEARCHING">RESEARCHING</option>
                    <option value="ALERT_SET">ALERT_SET</option>
                    <option value="TARGET_LOCKED">TARGET_LOCKED</option>
                    <option value="BOOKED">BOOKED</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                  <input
                    value={d.pnrCode}
                    onChange={(e) =>
                      setFlightDrafts((prev) => ({
                        ...prev,
                        [fl.id]: { ...d, pnrCode: e.target.value },
                      }))
                    }
                    placeholder="PNR code"
                    className="w-28 rounded border border-zinc-200 px-2 py-1 font-mono text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={d.bookedPriceEur}
                    onChange={(e) =>
                      setFlightDrafts((prev) => ({
                        ...prev,
                        [fl.id]: { ...d, bookedPriceEur: e.target.value },
                      }))
                    }
                    placeholder="Paid €"
                    className="w-20 rounded border border-zinc-200 px-2 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingFlightId === fl.id}
                    onClick={() => saveFlight(fl)}
                    className="rounded bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800"
                  >
                    Save
                  </button>
                  {fl.bookingUrl ? (
                    <a
                      href={fl.bookingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:underline"
                    >
                      Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Bypass cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bypassOptions.map((bp) => (
            <Card key={bp.id} className="border-amber-200 bg-amber-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-950">{bp.title}</span>
                <StatusPill value="MONITORING" label="Optional +€50 Bypass" />
              </div>
              <p className="mt-1 text-xs text-zinc-700">{bp.targetTimeWindow}</p>
              <p className="mt-1 text-xs text-zinc-600">{bp.benchmarkPriceNote}</p>
              {bp.baggageTrapWarning ? (
                <p className="mt-1.5 text-[11px] font-medium text-amber-900">{bp.baggageTrapWarning}</p>
              ) : null}
            </Card>
          ))}
        </div>
      </section>

      {/* Section C: Airline Fine-Print & Baggage Traps */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Luggage className="h-4 w-4 text-zinc-700" />
            <h3 className="text-sm font-semibold text-zinc-900">0 kg Checked-Bag Trap vs Included Tiers</h3>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-zinc-700">
            <li>
              <strong className="text-rose-700">0 kg Checked Bag:</strong> KLM (Basic/Light), Etihad (Basic), Oman Air (Super Saver), China Southern (Economy Light), China Eastern (Basic Europe–SEA).
            </li>
            <li>
              <strong className="text-emerald-700">Included Checked Bag:</strong> Qatar (Economy Lite 20 kg), Singapore Airlines (Economy Lite 25 kg), EVA Air (Discount 1×23 kg; Basic/Standard 2×23 kg), KLM / China Southern Standard (1×23 kg).
            </li>
            <li>
              <strong className="text-blue-700">Regional Freebies:</strong> Firefly FY2446 (10 kg checked + 7 kg carry-on FREE); Scoot TR248 (10 kg cabin FREE across 2 pieces).
            </li>
          </ul>
        </Card>

        <Card className="border-rose-200 bg-rose-50/30 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-700" />
            <h3 className="text-sm font-semibold text-rose-950">Middle East Hub Code Orange & Southern Rail Advisory</h3>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-zinc-700">
            <li>
              <strong>Avoid Saudia / Jeddah:</strong> Saudi Arabia reverted to NL Code Orange (Oct 9, 2026); Dutch insurers limit/deny Code Orange coverage. UAE/Qatar/Oman returned to Code Yellow Sep–Oct 2026.
            </li>
            <li>
              <strong>Defunct URT→KUL Flight:</strong> AirAsia stopped direct URT–KUL in Oct 2021. Do not plan a Surat Thani direct flight to KL.
            </li>
            <li>
              <strong>Hat Yai Rail Border:</strong> NL Code Yellow on Hat Yai & Sadao corridor vs UK FCDO warning — re-check NederlandWereldwijd before Jul 26.
            </li>
          </ul>
        </Card>
      </section>

      {/* Section D: Ground & Marine Transit Chain */}
      <section id="transit" className="space-y-3">
        <div className="flex items-center gap-2">
          <Train className="h-4 w-4 text-zinc-700" />
          <h2 className="text-sm font-semibold text-zinc-900">
            Section D — Ground & Marine Transit Chain ({data.transitLegs.length} Legs)
          </h2>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Date / Mode</th>
                  <th className="px-4 py-3">Route & Schedule</th>
                  <th className="px-4 py-3">Cost & Lead Time</th>
                  <th className="px-4 py-3">Warnings</th>
                  <th className="px-4 py-3">Booking / PNR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.transitLegs.map((tr) => {
                  const d = getTransitDraft(tr);
                  return (
                    <tr key={tr.id}>
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-mono font-semibold text-zinc-900">{tr.targetDate}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                          {tr.countryCode} · {tr.mode}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-zinc-900">{tr.title}</span>
                          <VerificationBadge status={tr.verificationStatus} />
                        </div>
                        <p className="mt-0.5 text-[11px] text-zinc-600">
                          {tr.departureHub} → {tr.arrivalHub}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-700">{tr.scheduleText}</p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-mono font-medium text-zinc-900">{tr.localCostText}</div>
                        <div className="mt-0.5 text-[11px] text-zinc-500">{tr.bookingLeadTime}</div>
                      </td>
                      <td className="px-4 py-3 align-top max-w-xs">
                        {tr.criticalWarning ? (
                          <span className="inline-block rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-950">
                            {tr.criticalWarning}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-col gap-1.5">
                          <select
                            value={d.bookingStatus}
                            onChange={(e) =>
                              setTransitDrafts((prev) => ({
                                ...prev,
                                [tr.id]: { ...d, bookingStatus: e.target.value },
                              }))
                            }
                            className="rounded border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                          >
                            <option value="UNBOOKED">UNBOOKED</option>
                            <option value="TARGETED">TARGETED</option>
                            <option value="BOOKED">BOOKED</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="SKIPPED">SKIPPED</option>
                          </select>
                          <div className="flex items-center gap-1">
                            <input
                              value={d.pnrCode}
                              onChange={(e) =>
                                setTransitDrafts((prev) => ({
                                  ...prev,
                                  [tr.id]: { ...d, pnrCode: e.target.value },
                                }))
                              }
                              placeholder="Ref / Seat"
                              className="w-24 rounded border border-zinc-200 px-1.5 py-1 font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              disabled={savingTransitId === tr.id}
                              onClick={() => saveTransit(tr)}
                              className="rounded bg-zinc-900 px-2 py-1 text-[11px] text-white"
                            >
                              Save
                            </button>
                            {tr.bookingUrl ? (
                              <a
                                href={tr.bookingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded border border-zinc-200 p-1 text-zinc-500 hover:text-zinc-900"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  );
}
