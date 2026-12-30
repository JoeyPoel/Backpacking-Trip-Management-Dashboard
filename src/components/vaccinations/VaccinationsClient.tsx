"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Minus,
  Plus,
  ShieldCheck,
  Syringe,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Card, PageHeader } from "@/components/ui/Primitives";
import type { VaccinationsData } from "@/server/services/vaccinations";
import { formatEur } from "@/lib/fx";
import { cn } from "@/lib/utils";

type VaccinationRow = VaccinationsData["vaccinations"][number];
type VaccinationStatusValue = VaccinationRow["status"];
type VaccinationPriorityValue = VaccinationRow["priority"];
type VaccinationCategoryValue = VaccinationRow["category"];
type FilterTab = "ALL" | "CORE" | "OPTIONAL" | "RESTRICTED_INFO";

const INSURER_PRESETS = [
  { id: "interpolis", label: "Interpolis ZonderMeer", monthlyEur: 8.82 },
  { id: "vgz", label: "VGZ Goed", monthlyEur: 11.7 },
  { id: "zk", label: "Zilveren Kruis 1 Ster", monthlyEur: 12.25 },
] as const;

const DUTCH_HEALTH_LINKS = [
  {
    title: "GGD Reisvaccinaties",
    subtitle: "Official booking & GGD Hollands Noorden intake",
    url: "https://www.ggdreisvaccinaties.nl/",
  },
  {
    title: "LCR Dengue Info",
    subtitle: "Official Dutch dengue risk & prevention guidance",
    url: "https://lcr.nl/infectieziekten/390",
  },
  {
    title: "LUMC Qdenga Restriction",
    subtitle: "Why Qdenga is restricted in the Netherlands",
    url: "https://www.vaccinatiepolilumc.nl/nieuws/qdenga-tekort/",
  },
  {
    title: "2027 Vaccine Reimbursement",
    subtitle: "Dutch aanvullende zorgverzekering comparison",
    url: "https://stadskliniek-vaccinaties.nl/vergoeding-reisvaccinaties/",
  },
  {
    title: "GGD 2026 Tariff Benchmark",
    subtitle: "Reference consult, DTP, Hep A & Typhoid rates",
    url: "https://www.ggdflevoland.nl/reizigersadvies-en-vaccinatie/tarieven-reizigersvaccinaties-2026/",
  },
  {
    title: "NederlandWereldwijd Reisadvies",
    subtitle: "Official NL government travel & health advisories",
    url: "https://www.nederlandwereldwijd.nl/reisadvies",
  },
] as const;

const STATUS_STYLES: Record<VaccinationStatusValue, { label: string; badgeClass: string }> = {
  NEEDED: { label: "Needed", badgeClass: "border-amber-300 bg-amber-100 text-amber-950" },
  BOOKED: { label: "Booked", badgeClass: "border-sky-300 bg-sky-100 text-sky-950" },
  DOSE_1_DONE: { label: "Dose 1 Done", badgeClass: "border-indigo-300 bg-indigo-100 text-indigo-950" },
  COMPLETED: { label: "Completed", badgeClass: "border-emerald-700 bg-emerald-700 text-white" },
  SKIPPED: { label: "Skipped / Opt.", badgeClass: "border-stone-300 bg-stone-100 text-stone-700" },
  NOT_ELIGIBLE: { label: "Restricted", badgeClass: "border-rose-300 bg-rose-100 text-rose-900" },
};

const PRIORITY_STYLES: Record<VaccinationPriorityValue, { label: string; chipClass: string }> = {
  CORE: { label: "Core", chipClass: "border-stone-900 bg-stone-900 text-white" },
  OPTIONAL: { label: "Optional", chipClass: "border-sky-300 bg-sky-50 text-sky-900" },
  RESTRICTED_INFO: { label: "Info / Restricted", chipClass: "border-rose-300 bg-rose-50 text-rose-900" },
};

interface EditDraft {
  scheduledDate: string;
  completedDate: string;
  clinicName: string;
  actualPaidEur: string;
  reimbursedEur: string;
  notes: string;
}

/**
 * Interactive Vaccinations & Dutch Travel Health client view with insurer break-even calculator,
 * dose progress tracking, inline editing, and custom shot creation.
 */
export function VaccinationsClient({ data }: { data: VaccinationsData }) {
  const router = useRouter();
  const [items, setItems] = useState<VaccinationRow[]>(data.vaccinations);
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, EditDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Dutch Aanvullende Zorgverzekering break-even calculator state
  const [monthlyPremiumEur, setMonthlyPremiumEur] = useState<string>("8.82");
  const [baseSurchargeMonthlyEur, setBaseSurchargeMonthlyEur] = useState<string>("0");
  const [includeRabiesInCalc, setIncludeRabiesInCalc] = useState<boolean>(false);

  // Add Vaccine modal state
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newCategory, setNewCategory] = useState<VaccinationCategoryValue>("VACCINE");
  const [newPriority, setNewPriority] = useState<VaccinationPriorityValue>("OPTIONAL");
  const [newDoses, setNewDoses] = useState<string>("1");
  const [newEstimatedEur, setNewEstimatedEur] = useState<string>("0");
  const [newTargetWindow, setNewTargetWindow] = useState<string>("May – Early Jun 2027");
  const [newClinicName, setNewClinicName] = useState<string>("Reisprik Hoorn");
  const [newGuidance, setNewGuidance] = useState<string>("");
  const [isCreating, setIsCreating] = useState<boolean>(false);

  const summary = useMemo(() => {
    const core = items.filter((v) => v.priority === "CORE");
    const coreCompleted = core.filter((v) => v.status === "COMPLETED").length;
    const dosesRequired = core.reduce((acc, v) => acc + v.dosesRequired, 0);
    const dosesCompleted = core.reduce((acc, v) => acc + v.dosesCompleted, 0);
    const estimatedCoreEur = Math.round(core.reduce((acc, v) => acc + v.estimatedEur, 0) * 100) / 100;
    const actualPaidEur = Math.round(items.reduce((acc, v) => acc + (v.actualPaidEur ?? 0), 0) * 100) / 100;
    const reimbursedEur = Math.round(items.reduce((acc, v) => acc + (v.reimbursedEur ?? 0), 0) * 100) / 100;
    return {
      coreCompleted,
      coreTotal: core.length,
      dosesCompleted,
      dosesRequired,
      estimatedCoreEur,
      actualPaidEur,
      reimbursedEur,
      netOutOfPocketEur: Math.max(0, Math.round((actualPaidEur - reimbursedEur) * 100) / 100),
    };
  }, [items]);

  const calcResult = useMemo(() => {
    const monthly = Math.max(0, Number.parseFloat(monthlyPremiumEur) || 0);
    const baseSurcharge = Math.max(0, Number.parseFloat(baseSurchargeMonthlyEur) || 0);
    const annualPolicyCost = Math.round((monthly + baseSurcharge) * 12 * 100) / 100;
    const coreOutOfPocket = data.summary.sweetSpotEur;
    const rabiesCost = includeRabiesInCalc ? data.summary.optionalRabiesEur : 0;
    const totalOutOfPocket = Math.round((coreOutOfPocket + rabiesCost) * 100) / 100;
    const deltaEur = Math.round((totalOutOfPocket - annualPolicyCost) * 100) / 100;
    return {
      annualPolicyCost,
      totalOutOfPocket,
      worthAdding: deltaEur > 0,
      deltaEur,
    };
  }, [monthlyPremiumEur, baseSurchargeMonthlyEur, includeRabiesInCalc, data.summary.sweetSpotEur, data.summary.optionalRabiesEur]);

  const filteredItems = useMemo(() => {
    if (filterTab === "ALL") return items;
    return items.filter((v) => v.priority === filterTab);
  }, [items, filterTab]);

  function getDraft(item: VaccinationRow): EditDraft {
    return (
      drafts[item.id] ?? {
        scheduledDate: item.scheduledDate ?? "",
        completedDate: item.completedDate ?? "",
        clinicName: item.clinicName ?? "",
        actualPaidEur: item.actualPaidEur != null ? String(item.actualPaidEur) : "",
        reimbursedEur: item.reimbursedEur != null ? String(item.reimbursedEur) : "",
        notes: item.notes ?? "",
      }
    );
  }

  function updateDraftField(item: VaccinationRow, field: keyof EditDraft, value: string): void {
    const current = getDraft(item);
    setDrafts((prev) => ({
      ...prev,
      [item.id]: { ...current, [field]: value },
    }));
  }

  async function patchVaccination(
    id: string,
    payload: Record<string, unknown>,
    successMsg?: string,
  ): Promise<void> {
    setSavingId(id);
    setFeedback(null);
    const res = await apiRequest<{ item: VaccinationRow }>(`/api/vaccinations/${id}`, {
      method: "PATCH",
      body: payload,
    });
    setSavingId(null);
    if (!res.ok || !res.data?.item) {
      setFeedback(res.error ?? "Failed to save update.");
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === id ? res.data!.item : row)));
    if (successMsg) setFeedback(successMsg);
    router.refresh();
  }

  async function handleDoseStep(item: VaccinationRow, delta: -1 | 1): Promise<void> {
    const nextDoses = Math.max(0, Math.min(item.dosesRequired, item.dosesCompleted + delta));
    if (nextDoses === item.dosesCompleted) return;
    let nextStatus: VaccinationStatusValue = item.status;
    if (item.dosesRequired > 0) {
      if (nextDoses >= item.dosesRequired) nextStatus = "COMPLETED";
      else if (nextDoses > 0) nextStatus = "DOSE_1_DONE";
      else if (item.status === "COMPLETED" || item.status === "DOSE_1_DONE") nextStatus = "NEEDED";
    }
    await patchVaccination(item.id, { dosesCompleted: nextDoses, status: nextStatus });
  }

  async function handleSaveDetails(item: VaccinationRow): Promise<void> {
    const draft = getDraft(item);
    const actualParsed = draft.actualPaidEur.trim() === "" ? null : Number.parseFloat(draft.actualPaidEur);
    const reimbParsed = draft.reimbursedEur.trim() === "" ? null : Number.parseFloat(draft.reimbursedEur);
    await patchVaccination(
      item.id,
      {
        scheduledDate: draft.scheduledDate.trim() || null,
        completedDate: draft.completedDate.trim() || null,
        clinicName: draft.clinicName.trim() || null,
        actualPaidEur: actualParsed !== null && Number.isFinite(actualParsed) ? actualParsed : null,
        reimbursedEur: reimbParsed !== null && Number.isFinite(reimbParsed) ? reimbParsed : null,
        notes: draft.notes.trim() || null,
      },
      `Saved ${item.name}`,
    );
  }

  async function handleDelete(item: VaccinationRow): Promise<void> {
    setSavingId(item.id);
    const res = await apiRequest<{ deleted: boolean }>(`/api/vaccinations/${item.id}`, {
      method: "DELETE",
    });
    setSavingId(null);
    if (!res.ok) {
      setFeedback(res.error ?? "Failed to delete entry.");
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    setExpandedId(null);
    setFeedback(`Deleted ${item.name}`);
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newName.trim() || !newGuidance.trim()) return;
    setIsCreating(true);
    setFeedback(null);
    const res = await apiRequest<{ item: VaccinationRow }>("/api/vaccinations", {
      method: "POST",
      body: {
        name: newName.trim(),
        category: newCategory,
        priority: newPriority,
        status: "NEEDED",
        dosesRequired: Math.max(0, Number.parseInt(newDoses, 10) || 1),
        dosesCompleted: 0,
        estimatedEur: Math.max(0, Number.parseFloat(newEstimatedEur) || 0),
        targetWindow: newTargetWindow.trim() || "May – Early Jun 2027",
        clinicName: newClinicName.trim() || null,
        guidanceNote: newGuidance.trim(),
      },
    });
    setIsCreating(false);
    if (!res.ok || !res.data?.item) {
      setFeedback(res.error ?? "Could not add vaccination record.");
      return;
    }
    setItems((prev) => [...prev, res.data!.item]);
    setAddModalOpen(false);
    setNewName("");
    setNewGuidance("");
    setNewEstimatedEur("0");
    setNewDoses("1");
    setFeedback(`Added ${res.data.item.name}`);
    router.refresh();
  }

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: "ALL", label: "All", count: items.length },
    { key: "CORE", label: "Core Required", count: items.filter((v) => v.priority === "CORE").length },
    { key: "OPTIONAL", label: "Optional", count: items.filter((v) => v.priority === "OPTIONAL").length },
    {
      key: "RESTRICTED_INFO",
      label: "Non-Vaccine / Info",
      count: items.filter((v) => v.priority === "RESTRICTED_INFO").length,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vaccinations & Travel Health"
        subtitle={`Reisprik Hoorn out-of-pocket plan (€198 standard / €392 w/ 2× Rabies — skipping aanvullende switch) for ${data.activeTrip.title}.`}
        actions={
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Vaccine / Shot
          </button>
        }
      />

      {feedback ? (
        <div className="flex items-center justify-between rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-medium text-stone-900">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-stone-500 hover:text-stone-900"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-emerald-700 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Core Readiness
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {summary.coreCompleted} / {summary.coreTotal}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            {summary.dosesCompleted} / {summary.dosesRequired} core doses completed
          </p>
        </Card>

        <Card className="border-l-4 border-l-amber-600 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Est. Core Cost
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(summary.estimatedCoreEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            GGD benchmark · Sweet Spot {formatEur(data.summary.sweetSpotEur)}
          </p>
        </Card>

        <Card className="border-l-4 border-l-sky-700 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Paid / Reimbursed
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-stone-950">
            {formatEur(summary.netOutOfPocketEur)}
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            Paid {formatEur(summary.actualPaidEur)} · Cashback {formatEur(summary.reimbursedEur)}
          </p>
        </Card>

        <Card className="border-l-4 border-l-rose-600 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">
            Decision Locked
          </p>
          <p className="mt-1.5 font-serif text-lg font-semibold text-stone-950">
            Reisprik Hoorn
          </p>
          <p className="mt-1 text-xs font-medium text-stone-700">
            Out-of-pocket · May–Jun 2027 (no switch)
          </p>
        </Card>
      </div>

      {/* Interactive Dutch Aanvullende Zorgverzekering Break-Even Calculator */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-stone-950">
                Dutch 2027 Aanvullende Zorgverzekering Break-Even Calculator
              </h2>
              <p className="mt-0.5 text-xs text-stone-600">
                Decision made: skipping aanvullende switch and using contracted Reisprik Hoorn
                out-of-pocket (€198 standard / €392 w/ 2× Rabies spaced ≥7d apart).
              </p>
            </div>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              calcResult.worthAdding
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-amber-400 bg-amber-100 text-amber-950",
            )}
          >
            {calcResult.worthAdding ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5" />
                Worth Adding (saves {formatEur(calcResult.deltaEur)})
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Pay Out-of-Pocket (saves {formatEur(Math.abs(calcResult.deltaEur))})
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {INSURER_PRESETS.map((preset) => {
            const isActive = Number.parseFloat(monthlyPremiumEur) === preset.monthlyEur;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setMonthlyPremiumEur(String(preset.monthlyEur))}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
                )}
              >
                {preset.label} · €{preset.monthlyEur.toFixed(2)}/mo
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block space-y-1 text-xs font-medium text-stone-700">
            Monthly Aanvullende Premium (€)
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyPremiumEur}
              onChange={(e) => setMonthlyPremiumEur(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-950 focus:border-stone-900 focus:outline-none"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-stone-700">
            Extra Base-Policy Surcharge (€/mo)
            <input
              type="number"
              min="0"
              step="0.01"
              value={baseSurchargeMonthlyEur}
              onChange={(e) => setBaseSurchargeMonthlyEur(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-950 focus:border-stone-900 focus:outline-none"
            />
          </label>

          <div className="flex flex-col justify-end">
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-900">
              <input
                type="checkbox"
                checked={includeRabiesInCalc}
                onChange={(e) => setIncludeRabiesInCalc(e.target.checked)}
                className="h-4 w-4 rounded border-stone-400 accent-stone-900"
              />
              Include 2x Rabies PrEP (+{formatEur(data.summary.optionalRabiesEur)})
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs">
            <span className="text-stone-700">12-month policy cost (premium + base surcharge)</span>
            <span className="font-mono font-bold text-stone-950">
              {formatEur(calcResult.annualPolicyCost)}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs">
            <span className="text-stone-700">Out-of-pocket GGD Sweet Spot{includeRabiesInCalc ? " + Rabies" : ""}</span>
            <span className="font-mono font-bold text-stone-950">
              {formatEur(calcResult.totalOutOfPocket)}
            </span>
          </div>
        </div>
      </Card>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilterTab(t.key)}
            className={cn(
              "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
              filterTab === t.key
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100",
            )}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* Vaccination Records List */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const isExpanded = expandedId === item.id;
          const draft = getDraft(item);
          const statusMeta = STATUS_STYLES[item.status];
          const priorityMeta = PRIORITY_STYLES[item.priority];
          const isSaving = savingId === item.id;

          return (
            <Card key={item.id} className="overflow-hidden">
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Syringe className="h-4 w-4 shrink-0 text-stone-700" />
                    <h3 className="text-sm font-semibold text-stone-950">{item.name}</h3>
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                        priorityMeta.chipClass,
                      )}
                    >
                      {priorityMeta.label}
                    </span>
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                        statusMeta.badgeClass,
                      )}
                    >
                      {statusMeta.label}
                    </span>
                    {item.verificationStatus === "NEEDS_LIVE_CHECK" ? (
                      <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                        Needs Live Check
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-stone-700">{item.guidanceNote}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-stone-600">
                    <span>Window: {item.targetWindow}</span>
                    <span>Est: {formatEur(item.estimatedEur)}</span>
                    {item.clinicName ? <span>Clinic: {item.clinicName}</span> : null}
                    {item.scheduledDate ? <span>Booked: {item.scheduledDate}</span> : null}
                    {item.officialUrl ? (
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-sans font-semibold text-sky-800 hover:underline"
                      >
                        Official link <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {item.dosesRequired > 0 ? (
                    <div className="inline-flex items-center rounded-xl border border-stone-300 bg-stone-50">
                      <button
                        type="button"
                        disabled={isSaving || item.dosesCompleted <= 0}
                        onClick={() => handleDoseStep(item, -1)}
                        className="flex h-8 w-8 items-center justify-center text-stone-700 hover:bg-stone-200 disabled:opacity-30"
                        aria-label="Decrease completed doses"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[44px] text-center font-mono text-xs font-bold text-stone-950">
                        {item.dosesCompleted}/{item.dosesRequired}
                      </span>
                      <button
                        type="button"
                        disabled={isSaving || item.dosesCompleted >= item.dosesRequired}
                        onClick={() => handleDoseStep(item, 1)}
                        className="flex h-8 w-8 items-center justify-center text-stone-700 hover:bg-stone-200 disabled:opacity-30"
                        aria-label="Increase completed doses"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}

                  <select
                    aria-label={`Status for ${item.name}`}
                    disabled={isSaving}
                    value={item.status}
                    onChange={(e) =>
                      patchVaccination(item.id, { status: e.target.value as VaccinationStatusValue })
                    }
                    className="h-8 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-900 focus:border-stone-900 focus:outline-none"
                  >
                    <option value="NEEDED">Needed</option>
                    <option value="BOOKED">Booked</option>
                    <option value="DOSE_1_DONE">Dose 1 Done</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="SKIPPED">Skipped / Opt.</option>
                    <option value="NOT_ELIGIBLE">Restricted</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-800 hover:bg-stone-100"
                  >
                    Details
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {isExpanded ? (
                <div className="space-y-3 border-t border-stone-200 bg-stone-50/70 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <label className="block space-y-1 text-xs font-medium text-stone-700">
                      Scheduled Date
                      <input
                        type="date"
                        value={draft.scheduledDate}
                        onChange={(e) => updateDraftField(item, "scheduledDate", e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-950"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-stone-700">
                      Completed Date
                      <input
                        type="date"
                        value={draft.completedDate}
                        onChange={(e) => updateDraftField(item, "completedDate", e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-950"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-stone-700">
                      Clinic Name
                      <input
                        type="text"
                        placeholder="Reisprik Hoorn"
                        value={draft.clinicName}
                        onChange={(e) => updateDraftField(item, "clinicName", e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-950"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-stone-700">
                      Actual Paid (€)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={draft.actualPaidEur}
                        onChange={(e) => updateDraftField(item, "actualPaidEur", e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-950"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium text-stone-700">
                      Reimbursed (€)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={draft.reimbursedEur}
                        onChange={(e) => updateDraftField(item, "reimbursedEur", e.target.value)}
                        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-950"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs font-medium text-stone-700">
                    Personal Notes / Batch Numbers
                    <textarea
                      rows={2}
                      value={draft.notes}
                      onChange={(e) => updateDraftField(item, "notes", e.target.value)}
                      placeholder="Appointment confirmation, batch number, booster expiry..."
                      className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-950"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-stone-500">
                      Countries: {item.appliesToCountries} · Source: {item.sourceDoc}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.isUserCreated ? (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleDelete(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveDetails(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isSaving ? "Saving..." : "Save Details"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>

      {/* Verified Dutch Health Resources Strip */}
      <Card className="space-y-3 p-5">
        <div>
          <h2 className="font-serif text-lg font-semibold text-stone-950">
            Verified Dutch Health &amp; Reimbursement Links
          </h2>
          <p className="text-xs text-stone-600">
            Official sources referenced directly from your trip audit documents.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DUTCH_HEALTH_LINKS.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/60 p-3 transition-colors hover:border-stone-400 hover:bg-white"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-stone-950 group-hover:underline">
                  {link.title}
                </p>
                <p className="mt-0.5 text-[11px] text-stone-600">{link.subtitle}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-stone-500" />
            </a>
          ))}
        </div>
      </Card>

      {/* Add Vaccine / Shot Modal */}
      {addModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[2px]"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-stone-300 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-serif text-lg font-semibold text-stone-950">
                Add Vaccine or Health Item
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <label className="block space-y-1 text-xs font-medium text-stone-700">
                Name *
                <input
                  required
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Japanese Encephalitis"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Category
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as VaccinationCategoryValue)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-950"
                  >
                    <option value="VACCINE">Vaccine</option>
                    <option value="CONSULT_ADMIN">Consult / Admin</option>
                    <option value="PREVENTION">Prevention / Info</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Priority
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as VaccinationPriorityValue)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-950"
                  >
                    <option value="CORE">Core Required</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="RESTRICTED_INFO">Info / Restricted</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Doses Required
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={newDoses}
                    onChange={(e) => setNewDoses(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm text-stone-950"
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Estimated Cost (€)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newEstimatedEur}
                    onChange={(e) => setNewEstimatedEur(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono text-sm text-stone-950"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Target Window
                  <input
                    type="text"
                    value={newTargetWindow}
                    onChange={(e) => setNewTargetWindow(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium text-stone-700">
                  Clinic
                  <input
                    type="text"
                    value={newClinicName}
                    onChange={(e) => setNewClinicName(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-stone-700">
                Guidance / Reason Note *
                <textarea
                  required
                  rows={3}
                  value={newGuidance}
                  onChange={(e) => setNewGuidance(e.target.value)}
                  placeholder="Why needed, GGD advice, or dose spacing note..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-950"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  {isCreating ? "Adding..." : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
