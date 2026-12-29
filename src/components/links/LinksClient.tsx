"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import { Card, CountryBadge, OfficialGovBadge, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import type { getLinksData } from "@/server/services/domain";

type LinksData = Awaited<ReturnType<typeof getLinksData>>;

const LINK_CATEGORIES = [
  { id: "ALL", label: "All Categories" },
  { id: "VISAS_ARRIVAL_CARDS", label: "Visas & Arrival Cards" },
  { id: "ADVISORIES_SAFETY", label: "Advisories & Safety" },
  { id: "FLIGHTS", label: "Flights" },
  { id: "TRAINS_BUSES", label: "Trains & Buses" },
  { id: "FERRIES_BOATS", label: "Ferries & Boats" },
  { id: "PARKS_TICKETS", label: "Parks & Tickets" },
  { id: "HOSTELS", label: "Hostels" },
  { id: "INSURANCE_HEALTH", label: "Insurance & Health" },
  { id: "MONEY_ESIM", label: "Money & eSIM" },
] as const;

/**
 * Searchable, filterable Booking Links Directory (`/links`) highlighting OFFICIAL GOV domains
 * and paid lookalike anti-scam warnings.
 */
export function LinksClient({ links }: { links: LinksData }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [govOnly, setGovOnly] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newCategory, setNewCategory] = useState("HOSTELS");
  const [newWhen, setNewWhen] = useState("On the road");

  const filtered = links.filter((l) => {
    if (govOnly && !l.isOfficialGov) return false;
    if (category !== "ALL" && l.category !== category) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return `${l.title} ${l.url} ${l.whenToUse} ${l.scamWarning ?? ""}`.toLowerCase().includes(q);
    }
    return true;
  });

  async function addLink(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    try {
      const res = await fetch(withBasePath("/api/links"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          url: newUrl.trim(),
          category: newCategory,
          whenToUse: newWhen.trim() || "Reference",
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewUrl("");
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to create link:", error);
    }
  }

  async function deleteLink(id: string): Promise<void> {
    try {
      const res = await fetch(withBasePath(`/api/links/${id}`), { method: "DELETE" });
      if (res.ok) router.refresh();
    } catch (error: unknown) {
      console.error("Failed to delete link:", error);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Booking Links Directory"
        subtitle={`${links.length} verified portals from the feasibility audit (${links.filter((l) => l.isOfficialGov).length} official government domains with anti-scam warnings).`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter URLs (tdac, mdac, evisa, firefly, wanua, bromo...)"
            className="w-full text-xs focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
        >
          {LINK_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800">
          <input
            type="checkbox"
            checked={govOnly}
            onChange={(e) => setGovOnly(e.target.checked)}
            className="rounded border-stone-300"
          />
          Official Gov Only
        </label>
      </div>

      <Card className="p-4 sm:p-5">
        <form onSubmit={addLink} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add personal booking / confirmation link..."
            className="min-h-[42px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm lg:min-w-48 lg:flex-1"
          />
          <input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://..."
            className="min-h-[42px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm lg:min-w-48 lg:flex-1"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="min-h-[42px] rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-sm"
          >
            {LINK_CATEGORIES.filter((c) => c.id !== "ALL").map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            value={newWhen}
            onChange={(e) => setNewWhen(e.target.value)}
            placeholder="When to use"
            className="min-h-[42px] w-full rounded-xl border border-stone-300 px-3 py-2 text-sm lg:w-36"
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" /> Add Link
          </button>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((link) => (
          <Card
            key={link.id}
            className={`flex flex-col justify-between border-l-4 p-5 ${
              link.isOfficialGov ? "border-l-emerald-700" : "border-l-stone-400"
            }`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {link.isOfficialGov ? <OfficialGovBadge /> : null}
                {link.countryCode ? <CountryBadge countryCode={link.countryCode} /> : null}
                <span className="rounded border border-stone-300 bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-stone-800">
                  {link.category.replace(/_/g, " ")}
                </span>
              </div>

              <h3 className="font-serif text-lg font-semibold text-stone-950">{link.title}</h3>
              <p className="text-sm text-stone-700">When: {link.whenToUse}</p>

              {link.scamWarning ? (
                <div className="flex items-start gap-2 rounded-lg border border-rose-400 bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                  <span>{link.scamWarning}</span>
                </div>
              ) : null}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-xs font-medium text-sky-700 hover:underline"
              >
                <span className="truncate">{link.url}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
              {link.isUserCreated ? (
                <button
                  type="button"
                  onClick={() => deleteLink(link.id)}
                  className="shrink-0 text-stone-400 hover:text-rose-600"
                  aria-label="Delete custom link"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
