"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  FileUp,
  Layers,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Card, CountryBadge, PageHeader } from "@/components/ui/Primitives";
import {
  buildMasterTripPlannerPrompt,
  buildTripAdjustmentPrompt,
  SAMPLE_JAPAN_DEMO_TRIP,
} from "@/lib/ai-prompts";
import { BASE_PATH, withBasePath } from "@/lib/base-path";
import { formatHumanRange } from "@/lib/destination-media";
import { formatEur } from "@/lib/fx";
import {
  tripAdjustSchema,
  tripImportSchema,
  type TripImportPayload,
} from "@/lib/trip-import-schema";

export interface StudioTourItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  regionLabel: string;
  coverImage: string;
  outboundDate: string;
  returnDepartDate: string;
  baseBudgetEur: number;
  isActive: boolean;
  stages: Array<{ countryCode: string; name: string; nights: number }>;
  counts: {
    stops: number;
    days: number;
    flights: number;
    transitLegs: number;
    todoTasks: number;
    budgetItems: number;
    risks: number;
  };
}

type StudioTab = "plan" | "import" | "adjust" | "tours";

/**
 * Interactive AI Trip Studio (`/ai-studio`) enabling 1-prompt AI trip generation,
 * validated JSON import (`POST /api/trips/import`), non-destructive AI patching
 * (`PATCH /api/trips/[id]/adjust`), and multi-tour lifecycle management.
 */
export function AiStudioClient({
  activeTripId,
  tours,
  initialExportJson,
}: {
  activeTripId: string;
  tours: StudioTourItem[];
  initialExportJson: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<StudioTab>("plan");
  const [originUrl, setOriginUrl] = useState(`http://localhost:3000${BASE_PATH}`);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOriginUrl(`${window.location.origin}${BASE_PATH}`);
    }
  }, []);

  // Tab 1: Plan with AI Prompt Builder
  const [destinations, setDestinations] = useState("Japan (Tokyo -> Hakone -> Kyoto -> Osaka)");
  const [datesOrDuration, setDatesOrDuration] = useState("10 nights, October 12 – October 22, 2027");
  const [budgetTarget, setBudgetTarget] = useState("€2,500–€3,000 total incl. flights");
  const [travelStyle, setTravelStyle] = useState("Solo backpacking, social hostels, Shinkansen, cultural food");
  const [passportCountry, setPassportCountry] = useState("Dutch / EU (EUR home currency)");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [importingSample, setImportingSample] = useState(false);
  const [sampleMessage, setSampleMessage] = useState<string | null>(null);

  // Tab 2: Import JSON
  const [importJsonText, setImportJsonText] = useState("");
  const [importingJson, setImportingJson] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Tab 3: Adjust Existing Trip
  const [adjustTripId, setAdjustTripId] = useState(activeTripId);
  const [exportedJson, setExportedJson] = useState(initialExportJson);
  const [loadingExport, setLoadingExport] = useState(false);
  const [changeRequest, setChangeRequest] = useState(
    "Add an extra buffer activity on Day 3, update warnings on the main hub stop, and log a new rail expense.",
  );
  const [copiedAdjustPrompt, setCopiedAdjustPrompt] = useState(false);
  const [patchJsonText, setPatchJsonText] = useState("");
  const [applyingPatch, setApplyingPatch] = useState(false);
  const [adjustStatus, setAdjustStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Tab 4: Tours Manager
  const [busyTourId, setBusyTourId] = useState<string | null>(null);
  const [tourStatus, setTourStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const masterPrompt = buildMasterTripPlannerPrompt({
    destinations,
    datesOrDuration,
    budgetTarget,
    travelStyle,
    passportCountry,
    apiBaseUrl: originUrl,
  });

  const curlImportSnippet = `curl -X POST "${originUrl}/api/trips/import" -H "Content-Type: application/json" -d @trip.json`;
  const psImportSnippet = `Invoke-RestMethod -Uri "${originUrl}/api/trips/import" -Method Post -ContentType "application/json" -InFile "trip.json"`;

  const selectedAdjustTour = tours.find((t) => t.id === adjustTripId) ?? tours[0];
  const adjustmentPrompt = selectedAdjustTour
    ? buildTripAdjustmentPrompt({
        tripId: selectedAdjustTour.id,
        tripTitle: selectedAdjustTour.title,
        exportedJson,
        userChangeRequest: changeRequest,
        apiBaseUrl: originUrl,
      })
    : "";

  // Live import JSON validation preview
  let parsedImportPreview: {
    valid: boolean;
    error?: string;
    payload?: TripImportPayload;
  } | null = null;
  if (importJsonText.trim()) {
    try {
      const raw: unknown = JSON.parse(importJsonText);
      const result = tripImportSchema.safeParse(raw);
      if (result.success) {
        parsedImportPreview = { valid: true, payload: result.data };
      } else {
        const firstIssue = result.error.issues[0];
        parsedImportPreview = {
          valid: false,
          error: firstIssue
            ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
            : "Schema validation failed",
        };
      }
    } catch (err: unknown) {
      parsedImportPreview = {
        valid: false,
        error: err instanceof Error ? `JSON syntax error: ${err.message}` : "Invalid JSON syntax",
      };
    }
  }

  // Live adjust patch validation preview
  let parsedPatchPreview: { valid: boolean; error?: string; keys?: string[] } | null = null;
  if (patchJsonText.trim()) {
    try {
      const raw: unknown = JSON.parse(patchJsonText);
      const result = tripAdjustSchema.safeParse(raw);
      if (result.success) {
        const activeKeys = Object.entries(result.data)
          .filter(([, val]) => (Array.isArray(val) ? val.length > 0 : Boolean(val)))
          .map(([k]) => k);
        parsedPatchPreview = { valid: true, keys: activeKeys };
      } else {
        const firstIssue = result.error.issues[0];
        parsedPatchPreview = {
          valid: false,
          error: firstIssue
            ? `${firstIssue.path.join(".")}: ${firstIssue.message}`
            : "Patch schema validation failed",
        };
      }
    } catch (err: unknown) {
      parsedPatchPreview = {
        valid: false,
        error: err instanceof Error ? `JSON syntax error: ${err.message}` : "Invalid JSON syntax",
      };
    }
  }

  async function copyText(
    value: string,
    setter: (flag: boolean) => void,
  ): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch (error: unknown) {
      console.error("Clipboard copy failed:", error);
    }
  }

  async function handleImportSampleDemo(): Promise<void> {
    setImportingSample(true);
    setSampleMessage(null);
    try {
      const res = await fetch(withBasePath("/api/trips/import"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(SAMPLE_JAPAN_DEMO_TRIP),
      });
      const json = (await res.json()) as {
        trip?: { title: string; slug: string };
        error?: string;
      };
      if (!res.ok) {
        setSampleMessage(json.error ?? "Failed to import sample tour");
        return;
      }
      setSampleMessage(
        `Saved & activated "${json.trip?.title ?? "Japan Autumn 2027"}"! Switch back anytime in the sidebar.`,
      );
      router.refresh();
    } catch (error: unknown) {
      console.error("Sample tour import error:", error);
      setSampleMessage("Network error while importing sample tour");
    } finally {
      setImportingSample(false);
    }
  }

  async function handleImportSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!parsedImportPreview?.valid || !parsedImportPreview.payload) return;
    setImportingJson(true);
    setImportStatus(null);
    try {
      const res = await fetch(withBasePath("/api/trips/import"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedImportPreview.payload),
      });
      const json = (await res.json()) as {
        trip?: { title: string };
        counts?: { stops: number; days: number };
        error?: string;
      };
      if (!res.ok) {
        setImportStatus({ ok: false, text: json.error ?? "Import rejected by server" });
        return;
      }
      setImportStatus({
        ok: true,
        text: `Imported "${json.trip?.title ?? "Tour"}" (${json.counts?.stops ?? 0} stops, ${json.counts?.days ?? 0} days) and activated it.`,
      });
      router.refresh();
    } catch (error: unknown) {
      console.error("Import JSON error:", error);
      setImportStatus({ ok: false, text: "Network error submitting trip JSON" });
    } finally {
      setImportingJson(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportJsonText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  async function handleSelectAdjustTour(tripId: string): Promise<void> {
    setAdjustTripId(tripId);
    setLoadingExport(true);
    try {
      const res = await fetch(withBasePath(`/api/trips/${tripId}/export`));
      if (res.ok) {
        const json = (await res.json()) as unknown;
        setExportedJson(JSON.stringify(json, null, 2));
      }
    } catch (error: unknown) {
      console.error("Failed to fetch export JSON:", error);
    } finally {
      setLoadingExport(false);
    }
  }

  async function handleApplyAdjustment(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!parsedPatchPreview?.valid || !adjustTripId) return;
    setApplyingPatch(true);
    setAdjustStatus(null);
    try {
      const res = await fetch(withBasePath(`/api/trips/${adjustTripId}/adjust`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: patchJsonText,
      });
      const json = (await res.json()) as {
        summary?: Record<string, number>;
        error?: string;
      };
      if (!res.ok) {
        setAdjustStatus({ ok: false, text: json.error ?? "Adjustment failed" });
        return;
      }
      const counts = Object.entries(json.summary ?? {})
        .filter(([, count]) => count > 0)
        .map(([k, count]) => `${k}: ${count}`)
        .join(" · ");
      setAdjustStatus({
        ok: true,
        text: `Applied non-destructive patch (${counts || "updated"}).`,
      });
      await handleSelectAdjustTour(adjustTripId);
      router.refresh();
    } catch (error: unknown) {
      console.error("Apply AI patch error:", error);
      setAdjustStatus({ ok: false, text: "Network error applying patch" });
    } finally {
      setApplyingPatch(false);
    }
  }

  async function handleActivateTour(tripId: string): Promise<void> {
    setBusyTourId(tripId);
    setTourStatus(null);
    try {
      const res = await fetch(withBasePath(`/api/trips/${tripId}/activate`), { method: "PATCH" });
      if (res.ok) {
        setTourStatus({ ok: true, text: "Switched active saved tour." });
        router.refresh();
      } else {
        setTourStatus({ ok: false, text: "Could not activate tour." });
      }
    } catch (error: unknown) {
      console.error("Activate tour error:", error);
      setTourStatus({ ok: false, text: "Network error switching tour." });
    } finally {
      setBusyTourId(null);
    }
  }

  async function handleDeleteTour(tour: StudioTourItem): Promise<void> {
    setBusyTourId(tour.id);
    setTourStatus(null);
    try {
      const res = await fetch(withBasePath(`/api/trips/${tour.id}`), { method: "DELETE" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setTourStatus({ ok: false, text: json.error ?? "Failed to delete tour" });
        return;
      }
      setTourStatus({ ok: true, text: `Deleted "${tour.title}".` });
      router.refresh();
    } catch (error: unknown) {
      console.error("Delete tour error:", error);
      setTourStatus({ ok: false, text: "Network error deleting tour" });
    } finally {
      setBusyTourId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Trip Studio & Multi-Tour Manager"
        subtitle="Let any AI plan a complete trip from one master prompt, POST the structured JSON straight into this app as a saved tour, or apply non-destructive AI adjustments anytime."
        actions={
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1">
            {(
              [
                { id: "plan", label: "1. Plan with AI", icon: Wand2 },
                { id: "import", label: "2. Import JSON", icon: FileUp },
                { id: "adjust", label: "3. Adjust with AI", icon: RefreshCw },
                { id: "tours", label: `4. Saved Tours (${tours.length})`, icon: Layers },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? "bg-stone-900 text-white"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        }
      />

      {/* Quick Start Workflow Banner */}
      <Card className="border-amber-200/80 bg-gradient-to-r from-amber-50/80 via-white to-stone-50 p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Zero-Friction AI Workflow: Prompt → JSON → Saved Tour</span>
            </div>
            <p className="text-xs text-stone-600">
              Machine-readable API spec at{" "}
              <Link href="/api/trips/schema" className="font-mono text-stone-900 underline">
                /api/trips/schema
              </Link>{" "}
              · Import endpoint:{" "}
              <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">
                POST /api/trips/import
              </code>{" "}
              · Non-destructive adjust:{" "}
              <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">
                PATCH /api/trips/[id]/adjust
              </code>
            </p>
          </div>
          <button
            type="button"
            disabled={importingSample}
            onClick={handleImportSampleDemo}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-stone-800 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 text-amber-300" />
            {importingSample ? "Importing Demo..." : "Try 1-Click Demo: Japan Autumn (10d)"}
          </button>
        </div>
        {sampleMessage ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <span>{sampleMessage}</span>
            <Link href="/" className="font-semibold underline">
              Open Command Center →
            </Link>
          </div>
        ) : null}
      </Card>

      {/* TAB 1: PLAN WITH AI PROMPT BUILDER */}
      {tab === "plan" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="space-y-4 p-5 lg:col-span-5">
            <h2 className="font-serif text-base font-medium text-stone-900">
              Trip Brief Parameters
            </h2>
            <p className="text-xs text-stone-500">
              Fill your constraints once. Copy the generated Master Prompt into Claude, ChatGPT, or
              Gemini—it forces seasonality checks, visa math, booking links, risk Plan Bs, and valid
              JSON ready for <code className="font-mono">POST /api/trips/import</code>.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-stone-700">Destinations / Corridor</label>
                <input
                  value={destinations}
                  onChange={(e) => setDestinations(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Dates / Duration</label>
                <input
                  value={datesOrDuration}
                  onChange={(e) => setDatesOrDuration(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Budget Target</label>
                <input
                  value={budgetTarget}
                  onChange={(e) => setBudgetTarget(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Travel Style & Pace</label>
                <input
                  value={travelStyle}
                  onChange={(e) => setTravelStyle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Passport & Home Currency</label>
                <input
                  value={passportCountry}
                  onChange={(e) => setPassportCountry(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-medium text-stone-700">Dashboard API Base URL</label>
                <input
                  value={originUrl}
                  onChange={(e) => setOriginUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-stone-700">
                  Direct API POST Command (curl / PowerShell)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(curlImportSnippet, setCopiedCurl)}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                >
                  {copiedCurl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedCurl ? "Copied" : "Copy curl"}
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[10px] text-stone-600">
                {curlImportSnippet}
                {"\n"}
                {psImportSnippet}
              </pre>
            </div>
          </Card>

          <Card className="flex flex-col p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="font-serif text-base font-medium text-stone-900">
                  All-in-One Master Prompt
                </h2>
                <p className="text-xs text-stone-500">
                  Paste the AI&apos;s JSON output into Tab 2 (&ldquo;Import JSON&rdquo;) or let an
                  AI agent curl/POST it directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(masterPrompt, setCopiedPrompt)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800"
              >
                {copiedPrompt ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedPrompt ? "Prompt Copied!" : "Copy Master Prompt"}
              </button>
            </div>
            <textarea
              readOnly
              value={masterPrompt}
              rows={24}
              className="w-full flex-1 rounded-xl border border-stone-200 bg-stone-950 p-4 font-mono text-[11px] leading-relaxed text-stone-200"
            />
          </Card>
        </div>
      ) : null}

      {/* TAB 2: IMPORT AI JSON */}
      {tab === "import" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="space-y-4 p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-base font-medium text-stone-900">
                  Paste AI Trip JSON or Upload `.json`
                </h2>
                <p className="text-xs text-stone-500">
                  Validated live against <code className="font-mono">tripImportSchema</code> before
                  saving.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportJsonText(JSON.stringify(SAMPLE_JAPAN_DEMO_TRIP, null, 2))}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Load Sample JSON
                </button>
                <label className="cursor-pointer rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50">
                  Upload .json
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3">
              <textarea
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                rows={18}
                placeholder='{ "activate": true, "mode": "upsert", "trip": { ... }, "stages": [ ... ], "stops": [ ... ], "days": [ ... ] }'
                className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-[11px] text-stone-800"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-stone-500">
                  Slug collisions with <code className="font-mono">mode: &ldquo;upsert&rdquo;</code>{" "}
                  cleanly replace only that tour&apos;s slug, never affecting SEA 2027.
                </span>
                <button
                  type="submit"
                  disabled={!parsedImportPreview?.valid || importingJson}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  {importingJson ? "Saving Tour..." : "Save & Activate Tour"}
                </button>
              </div>
            </form>

            {importStatus ? (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  importStatus.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                {importStatus.text}{" "}
                {importStatus.ok ? (
                  <Link href="/" className="ml-2 font-semibold underline">
                    View Active Tour →
                  </Link>
                ) : null}
              </div>
            ) : null}
          </Card>

          <Card className="space-y-3 p-5 lg:col-span-4">
            <h2 className="font-serif text-base font-medium text-stone-900">
              Live Schema Check &amp; Preview
            </h2>
            {!parsedImportPreview ? (
              <p className="text-xs text-stone-500">
                Paste JSON on the left to inspect country stages, stops, day count, and budget totals
                before committing.
              </p>
            ) : parsedImportPreview.valid && parsedImportPreview.payload ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
                  Schema Valid — Ready to import
                </div>
                <div>
                  <p className="font-serif text-base font-medium text-stone-900">
                    {parsedImportPreview.payload.trip.title}
                  </p>
                  <p className="text-stone-500">{parsedImportPreview.payload.trip.subtitle}</p>
                  <p className="mt-1 font-mono text-[11px] text-stone-700">
                    {parsedImportPreview.payload.trip.outboundDate} →{" "}
                    {parsedImportPreview.payload.trip.returnDepartDate} (
                    {parsedImportPreview.payload.trip.totalNights}n)
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-[11px]">
                  <div>Stages: {parsedImportPreview.payload.stages.length}</div>
                  <div>Stops: {parsedImportPreview.payload.stops.length}</div>
                  <div>Days: {parsedImportPreview.payload.days.length}</div>
                  <div>Flights: {parsedImportPreview.payload.flights.length}</div>
                  <div>Todos: {parsedImportPreview.payload.todos.length}</div>
                  <div>Budget Items: {parsedImportPreview.payload.budgetItems.length}</div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                <p className="font-semibold">Validation Error</p>
                <p className="mt-1 font-mono text-[11px]">{parsedImportPreview.error}</p>
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {/* TAB 3: ADJUST EXISTING TRIP WITH AI */}
      {tab === "adjust" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="space-y-4 p-5 lg:col-span-6">
            <h2 className="font-serif text-base font-medium text-stone-900">
              Step A — Generate Adjustment Prompt
            </h2>
            <p className="text-xs text-stone-500">
              Select a saved tour and describe what to change. This packages the live exported JSON
              and rules that preserve your booked hostels, PNR codes, and paid expenses.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-stone-700">Target Saved Tour</label>
                <select
                  value={adjustTripId}
                  onChange={(e) => handleSelectAdjustTour(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  {tours.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.counts.stops} stops · {t.counts.days} days)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-stone-700">What Should AI Change?</label>
                <textarea
                  value={changeRequest}
                  onChange={(e) => setChangeRequest(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-stone-200 p-3 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-stone-500">
                {loadingExport
                  ? "Refreshing live JSON..."
                  : `Live snapshot: ${(exportedJson.length / 1024).toFixed(1)} KB`}
              </span>
              <button
                type="button"
                onClick={() => copyText(adjustmentPrompt, setCopiedAdjustPrompt)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800"
              >
                {copiedAdjustPrompt ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedAdjustPrompt ? "Copied Adjustment Prompt!" : "Copy Prompt + Exported JSON"}
              </button>
            </div>

            <textarea
              readOnly
              value={adjustmentPrompt}
              rows={12}
              className="w-full rounded-xl border border-stone-200 bg-stone-950 p-3 font-mono text-[10px] text-stone-200"
            />
          </Card>

          <Card className="space-y-4 p-5 lg:col-span-6">
            <h2 className="font-serif text-base font-medium text-stone-900">
              Step B — Paste &amp; Apply AI Patch (`PATCH /adjust`)
            </h2>
            <p className="text-xs text-stone-500">
              Paste the JSON patch returned by your AI. Existing hostel confirmations, PNRs, and
              paid ledger rows are preserved automatically.
            </p>

            <form onSubmit={handleApplyAdjustment} className="space-y-3">
              <textarea
                value={patchJsonText}
                onChange={(e) => setPatchJsonText(e.target.value)}
                rows={14}
                placeholder='{ "summaryNote": "Shift day 3", "addActivities": [ ... ], "addNotes": [ ... ] }'
                className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-[11px] text-stone-800"
              />

              {parsedPatchPreview ? (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    parsedPatchPreview.valid
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-900"
                  }`}
                >
                  {parsedPatchPreview.valid
                    ? `Patch Valid (${parsedPatchPreview.keys?.join(", ") || "empty patch"})`
                    : parsedPatchPreview.error}
                </div>
              ) : null}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!parsedPatchPreview?.valid || applyingPatch}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {applyingPatch ? "Applying Patch..." : "Apply Non-Destructive Patch"}
                </button>
              </div>
            </form>

            {adjustStatus ? (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  adjustStatus.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                {adjustStatus.text}
              </div>
            ) : null}
          </Card>
        </div>
      ) : null}

      {/* TAB 4: SAVED TOURS MANAGER */}
      {tab === "tours" ? (
        <div className="space-y-4">
          {tourStatus ? (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                tourStatus.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              {tourStatus.text}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tours.map((tour) => (
              <Card
                key={tour.id}
                className={`overflow-hidden ${tour.isActive ? "ring-2 ring-stone-900" : ""}`}
              >
                <div className="relative h-32 w-full bg-stone-900">
                  <Image
                    src={withBasePath(tour.coverImage || "/images/destinations/komodo-rinjani.png")}
                    alt={tour.title}
                    width={640}
                    height={320}
                    className="h-full w-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                        {formatHumanRange(tour.outboundDate, tour.returnDepartDate)} ·{" "}
                        {tour.regionLabel}
                      </p>
                      <h3 className="font-serif text-lg font-medium text-white">{tour.title}</h3>
                    </div>
                    {tour.isActive ? (
                      <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        ACTIVE
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-3 p-4">
                  <p className="text-xs text-stone-600">{tour.subtitle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tour.stages.map((st) => (
                      <CountryBadge
                        key={`${tour.id}-${st.countryCode}`}
                        countryCode={st.countryCode}
                        countryName={st.name}
                        showName
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px] text-stone-600">
                    <span>{tour.counts.stops} stops</span>
                    <span>{tour.counts.days} days</span>
                    <span>{tour.counts.todoTasks} tasks</span>
                    <span>Base: {formatEur(tour.baseBudgetEur)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    <div className="flex flex-wrap gap-2">
                      {!tour.isActive ? (
                        <button
                          type="button"
                          disabled={busyTourId === tour.id}
                          onClick={() => handleActivateTour(tour.id)}
                          className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-50"
                        >
                          Activate Tour
                        </button>
                      ) : (
                        <Link
                          href="/"
                          className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
                        >
                          Open Dashboard
                        </Link>
                      )}
                      <a
                        href={withBasePath(`/api/trips/${tour.id}/export`)}
                        download={`${tour.slug}.json`}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        <Download className="h-3.5 w-3.5" /> Export JSON
                      </a>
                    </div>
                    <button
                      type="button"
                      disabled={tours.length <= 1 || busyTourId === tour.id}
                      onClick={() => handleDeleteTour(tour)}
                      title={
                        tours.length <= 1
                          ? "Cannot delete the sole remaining saved tour"
                          : "Delete saved tour"
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
