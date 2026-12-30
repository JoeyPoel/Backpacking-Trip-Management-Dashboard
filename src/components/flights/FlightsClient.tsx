"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, Luggage, Plane, Train } from "lucide-react";
import {
  Card,
  CountryBadge,
  PageHeader,
  StatusPill,
  VerificationBadge,
} from "@/components/ui/Primitives";
import { getTransitMedia } from "@/lib/activity-media";
import { withBasePath } from "@/lib/base-path";
import { formatHumanDate } from "@/lib/destination-media";
import { formatEur } from "@/lib/fx";
import type { getFlightsAndTransitData } from "@/server/services/flights";

const REGIONAL_FLIGHT_PHOTOS: Record<string, string> = {
  "reg-flight-2-kbv-sin": "/images/destinations/singapore.webp",
  "reg-flight-3-sin-yia": "/images/destinations/java-bromo.webp",
  "reg-flight-4a-lbj-sin": "/images/destinations/singapore.webp",
  "reg-flight-4b-sin-sai": "/images/destinations/bangkok.webp",
  "reg-flight-5-han-lpq": "/images/destinations/taman-negara.webp",
};

type FlightsData = Awaited<ReturnType<typeof getFlightsAndTransitData>>;

/**
 * Flights & Transit Hub (`/flights`) featuring boarding-pass regional flight cards,
 * Intercontinental Strategy Matrix, Baggage & Code Orange warnings, and 18-leg transit chain.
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
      const res = await fetch(withBasePath(`/api/flights/${f.id}`), {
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
      const res = await fetch(withBasePath(`/api/transit/${t.id}`), {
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
        subtitle="6-flight spine (2 intercontinental + 4 regional hops), bypass flights, baggage rules, and overland & marine transit legs."
      />

      {/* Section A: Intercontinental Strategy Matrix */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-stone-950">
            Section A — Intercontinental Strategy Matrix
          </h2>
          <span className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-stone-700">
            Flight #1 PAID (€630) · Return #6 1-stop ~€370 (Oct 14)
          </span>
        </div>

        <Card className="overflow-hidden">
          {/* Mobile Stacked Intercontinental Flight Cards */}
          <div className="divide-y divide-stone-200 md:hidden">
            {icOptions.map((opt) => {
              const d = getFlightDraft(opt);
              return (
                <div
                  key={`mob-${opt.id}`}
                  className={`space-y-3 p-4 ${opt.isRecommended ? "bg-emerald-50/50" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {opt.isRecommended ? (
                          <StatusPill value="BOOKED" label="Recommended" />
                        ) : null}
                        <VerificationBadge status={opt.verificationStatus} hideWhenVerified />
                      </div>
                      <h3 className="text-sm font-semibold text-stone-950">{opt.title}</h3>
                      <p className="text-xs text-stone-700">{opt.airline}</p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-stone-950">
                      {formatEur(opt.targetBudgetEur)}
                    </span>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-700">
                    <p className="font-mono font-semibold text-stone-900">{opt.targetTimeWindow}</p>
                    <p className="mt-0.5">{opt.benchmarkPriceNote}</p>
                    <p className="mt-0.5">Window: {opt.bookingWindow}</p>
                  </div>
                  {opt.transitRiskNote ? (
                    <p className="rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-950">
                      {opt.transitRiskNote}
                    </p>
                  ) : null}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={d.bookingStatus}
                      onChange={(e) =>
                        setFlightDrafts((prev) => ({
                          ...prev,
                          [opt.id]: { ...d, bookingStatus: e.target.value },
                        }))
                      }
                      className="min-h-[42px] rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="RESEARCHING">RESEARCHING</option>
                      <option value="ALERT_SET">ALERT_SET</option>
                      <option value="TARGET_LOCKED">TARGET_LOCKED</option>
                      <option value="BOOKED">BOOKED</option>
                      <option value="SKIPPED">SKIPPED</option>
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        value={d.pnrCode}
                        onChange={(e) =>
                          setFlightDrafts((prev) => ({
                            ...prev,
                            [opt.id]: { ...d, pnrCode: e.target.value },
                          }))
                        }
                        placeholder="PNR"
                        className="min-h-[42px] flex-1 rounded-xl border border-stone-300 px-3 font-mono text-xs"
                      />
                      <button
                        type="button"
                        disabled={savingFlightId === opt.id}
                        onClick={() => saveFlight(opt)}
                        className="min-h-[42px] rounded-xl bg-stone-900 px-4 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      {opt.bookingUrl ? (
                        <a
                          href={opt.bookingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-stone-300 text-stone-700"
                          aria-label="Open booking URL"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-300 bg-stone-200/80 text-xs font-semibold uppercase tracking-wider text-stone-950">
                <tr>
                  <th className="px-4 py-3">Architecture</th>
                  <th className="px-4 py-3">Routing &amp; Benchmark</th>
                  <th className="px-4 py-3">Target w/ Bag</th>
                  <th className="px-4 py-3">Status &amp; PNR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {icOptions.map((opt) => {
                  const d = getFlightDraft(opt);
                  return (
                    <tr
                      key={opt.id}
                      className={opt.isRecommended ? "bg-emerald-50/50" : "even:bg-stone-50/80"}
                    >
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-stone-900">{opt.title}</span>
                          {opt.isRecommended ? (
                            <StatusPill value="BOOKED" label="Recommended" />
                          ) : null}
                          <VerificationBadge status={opt.verificationStatus} />
                        </div>
                        <p className="mt-1 text-xs text-stone-600">{opt.airline}</p>
                        {opt.transitRiskNote ? (
                          <p className="mt-1 text-xs text-amber-800">{opt.transitRiskNote}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <p className="font-mono text-xs text-stone-800">
                          {opt.targetTimeWindow}
                        </p>
                        <p className="mt-1 text-xs text-stone-600">{opt.benchmarkPriceNote}</p>
                        <p className="mt-1 text-xs text-stone-600">
                          Window: {opt.bookingWindow}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono font-semibold text-stone-900">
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
                            className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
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
                              className="w-20 rounded-md border border-stone-200 px-1.5 py-1 font-mono text-xs"
                            />
                            <button
                              type="button"
                              disabled={savingFlightId === opt.id}
                              onClick={() => saveFlight(opt)}
                              className="rounded-md bg-stone-900 px-2 py-1 text-xs text-white"
                            >
                              Save
                            </button>
                            {opt.bookingUrl ? (
                              <a
                                href={opt.bookingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-md border border-stone-200 p-1 text-stone-600 hover:text-stone-900"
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

      {/* Section B: Boarding-Pass Regional Hops + Bypass Options */}
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-medium text-stone-900">
          Section B — Regional Flights (#2, #3, #4A/#4B, #5) &amp; Storm Bypass
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {regionalCore.map((fl) => {
            const d = getFlightDraft(fl);
            const flPhoto = REGIONAL_FLIGHT_PHOTOS[fl.slug] ?? "/images/destinations/thai-islands.webp";
            return (
              <Card key={fl.id} className="overflow-hidden">
                <div className="relative h-24 w-full bg-stone-900">
                  <Image
                    src={withBasePath(flPhoto)}
                    alt={fl.title}
                    width={640}
                    height={200}
                    className="h-full w-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/40 to-transparent" />
                  <div className="absolute inset-x-4 bottom-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 text-white">
                      <span className="font-mono text-lg font-semibold tracking-tight">
                        {fl.originIata}
                      </span>
                      <Plane className="h-4 w-4 text-sky-300" />
                      <span className="font-mono text-lg font-semibold tracking-tight">
                        {fl.destinationIata}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-stone-200">
                        {formatHumanDate(fl.targetDate)}
                      </span>
                      <VerificationBadge status={fl.verificationStatus} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 p-4 text-xs">
                  <div>
                    <h3 className="font-serif text-base font-medium text-stone-900">{fl.title}</h3>
                    <p className="text-stone-600">
                      {fl.airline} {fl.flightNumber ? `· ${fl.flightNumber}` : ""}
                    </p>
                  </div>

                  <p className="font-mono text-xs text-stone-800">{fl.targetTimeWindow}</p>
                  <p className="text-stone-600">
                    <strong>Benchmark:</strong> {fl.benchmarkPriceNote} (budget{" "}
                    {formatEur(fl.targetBudgetEur)})
                  </p>
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900">
                    <strong>Baggage:</strong> {fl.baggageRule}
                  </p>
                  {fl.baggageTrapWarning ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      {fl.baggageTrapWarning}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                    <select
                      value={d.bookingStatus}
                      onChange={(e) =>
                        setFlightDrafts((prev) => ({
                          ...prev,
                          [fl.id]: { ...d, bookingStatus: e.target.value },
                        }))
                      }
                      className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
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
                      className="w-28 rounded-lg border border-stone-200 px-2 py-1 font-mono text-xs"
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
                      className="w-20 rounded-lg border border-stone-200 px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingFlightId === fl.id}
                      onClick={() => saveFlight(fl)}
                      className="rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-stone-800"
                    >
                      Save
                    </button>
                    {fl.bookingUrl ? (
                      <a
                        href={fl.bookingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:underline"
                      >
                        Portal <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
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
              <p className="mt-1 text-xs text-stone-700">{bp.targetTimeWindow}</p>
              <p className="mt-1 text-xs text-stone-600">{bp.benchmarkPriceNote}</p>
              {bp.baggageTrapWarning ? (
                <p className="mt-1.5 text-xs font-medium text-amber-900">
                  {bp.baggageTrapWarning}
                </p>
              ) : null}
            </Card>
          ))}
        </div>
      </section>

      {/* Section C: Airline Fine-Print & Baggage Traps */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <Luggage className="h-4 w-4 text-stone-700" />
            <h3 className="font-serif text-base font-medium text-stone-900">
              0 kg Checked-Bag Trap vs Included Tiers
            </h3>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-stone-700">
            <li>
              <strong className="text-rose-700">0 kg Checked Bag:</strong> KLM (Basic/Light), Etihad
              (Basic), Oman Air (Super Saver), China Southern (Economy Light), China Eastern (Basic
              Europe–SEA).
            </li>
            <li>
              <strong className="text-emerald-700">Included Checked Bag:</strong> Qatar (Economy Lite
              20 kg), Singapore Airlines (Economy Lite 25 kg), EVA Air (Discount 1×23 kg;
              Basic/Standard 2×23 kg), KLM / China Southern Standard (1×23 kg).
            </li>
            <li>
              <strong className="text-sky-700">Regional Freebies:</strong> Scoot TR685 / TR248 /
              TR291 (10 kg cabin FREE); Singapore Airlines SQ164 (25 kg checked bag FREE + 7 kg
              cabin); avoids AirAsia 7 kg cabin trap.
            </li>
            <li>
              <strong className="text-amber-800">Power Bank Rule (Jan 1, 2027):</strong> SIA &amp;
              Scoot strictly enforce &gt;100 Wh bans — crisp factory Wh label required, seat pocket
              only, never overhead bin or charging in flight.
            </li>
          </ul>
        </Card>

        <Card className="border-rose-200 bg-rose-50/30 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-700" />
            <h3 className="font-serif text-base font-medium text-rose-950">
              Middle East Hub Code Orange &amp; Southern Rail Advisory
            </h3>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs text-stone-700">
            <li>
              <strong>Avoid Saudia / Jeddah:</strong> Saudi Arabia reverted to NL Code Orange (Oct 9,
              2026); Dutch insurers limit/deny Code Orange coverage. UAE/Qatar/Oman returned to Code
              Yellow Sep–Oct 2026.
            </li>
            <li>
              <strong>Defunct URT→KUL Flight:</strong> AirAsia stopped direct URT–KUL in Oct 2021. Do
              not plan a Surat Thani direct flight to KL.
            </li>
            <li>
              <strong>Hat Yai Rail Border:</strong> NL Code Yellow on Hat Yai &amp; Sadao corridor vs
              UK FCDO warning — re-check NederlandWereldwijd before Jul 26.
            </li>
          </ul>
        </Card>
      </section>

      {/* Section D: Ground & Marine Transit Chain */}
      <section id="transit" className="space-y-3">
        <div className="flex items-center gap-2">
          <Train className="h-4 w-4 text-stone-700" />
          <h2 className="font-serif text-lg font-medium text-stone-900">
            Section D — Ground &amp; Marine Transit Chain ({data.transitLegs.length} Legs)
          </h2>
        </div>

        <Card className="overflow-hidden">
          {/* Mobile Stacked Transit Leg Cards */}
          <div className="divide-y divide-stone-200 md:hidden">
            {data.transitLegs.map((tr) => {
              const d = getTransitDraft(tr);
              return (
                <div key={`mob-${tr.id}`} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-stone-700">
                          {formatHumanDate(tr.targetDate)}
                        </span>
                        <CountryBadge countryCode={tr.countryCode} />
                        <VerificationBadge status={tr.verificationStatus} hideWhenVerified />
                      </div>
                      <p className="text-sm font-semibold text-stone-950">{tr.title}</p>
                      <p className="text-xs text-stone-700">
                        {tr.departureHub} → {tr.arrivalHub}
                      </p>
                      <p className="font-mono text-xs font-medium text-stone-800">
                        {tr.scheduleText}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-stone-950">
                      {tr.localCostText}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600">{tr.bookingLeadTime}</p>
                  {tr.criticalWarning ? (
                    <p className="rounded-lg border border-amber-400 bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-950">
                      {tr.criticalWarning}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={d.bookingStatus}
                      onChange={(e) =>
                        setTransitDrafts((prev) => ({
                          ...prev,
                          [tr.id]: { ...d, bookingStatus: e.target.value },
                        }))
                      }
                      className="min-h-[42px] flex-1 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-semibold"
                    >
                      <option value="UNBOOKED">UNBOOKED</option>
                      <option value="TARGETED">TARGETED</option>
                      <option value="BOOKED">BOOKED</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="SKIPPED">SKIPPED</option>
                    </select>
                    <input
                      value={d.pnrCode}
                      onChange={(e) =>
                        setTransitDrafts((prev) => ({
                          ...prev,
                          [tr.id]: { ...d, pnrCode: e.target.value },
                        }))
                      }
                      placeholder="Ref"
                      className="min-h-[42px] w-24 rounded-xl border border-stone-300 px-2.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={savingTransitId === tr.id}
                      onClick={() => saveTransit(tr)}
                      className="min-h-[42px] rounded-xl bg-stone-900 px-3.5 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    {tr.bookingUrl ? (
                      <a
                        href={tr.bookingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-stone-300 text-stone-700"
                        aria-label="Open transit booking link"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-300 bg-stone-200/80 text-xs font-semibold uppercase tracking-wider text-stone-950">
                <tr>
                  <th className="px-4 py-3">Date / Country</th>
                  <th className="px-4 py-3">Route &amp; Schedule</th>
                  <th className="px-4 py-3">Cost &amp; Lead Time</th>
                  <th className="px-4 py-3">Warnings</th>
                  <th className="px-4 py-3">Booking / PNR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {data.transitLegs.map((tr) => {
                  const d = getTransitDraft(tr);
                  return (
                    <tr key={tr.id} className="even:bg-stone-50/80">
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <div className="font-mono font-semibold text-stone-900">
                          {formatHumanDate(tr.targetDate)}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <CountryBadge countryCode={tr.countryCode} />
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-start gap-2.5">
                          <Image
                            src={withBasePath(
                              getTransitMedia(tr.title, tr.mode, tr.countryCode),
                            )}
                            alt={tr.title}
                            width={112}
                            height={80}
                            className="hidden h-10 w-14 shrink-0 rounded-md border border-stone-200 object-cover sm:block"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-stone-900">{tr.title}</span>
                              <VerificationBadge status={tr.verificationStatus} />
                            </div>
                            <p className="mt-0.5 text-xs text-stone-600">
                              {tr.departureHub} → {tr.arrivalHub}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-stone-700">
                              {tr.scheduleText}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-mono font-medium text-stone-900">
                          {tr.localCostText}
                        </div>
                        <div className="mt-0.5 text-xs text-stone-600">{tr.bookingLeadTime}</div>
                      </td>
                      <td className="px-4 py-3 align-top max-w-xs">
                        {tr.criticalWarning ? (
                          <span className="inline-block rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-950">
                            {tr.criticalWarning}
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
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
                            className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs"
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
                              className="w-24 rounded-md border border-stone-200 px-1.5 py-1 font-mono text-xs"
                            />
                            <button
                              type="button"
                              disabled={savingTransitId === tr.id}
                              onClick={() => saveTransit(tr)}
                              className="rounded-md bg-stone-900 px-2 py-1 text-xs text-white"
                            >
                              Save
                            </button>
                            {tr.bookingUrl ? (
                              <a
                                href={tr.bookingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-md border border-stone-200 p-1 text-stone-600 hover:text-stone-900"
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
