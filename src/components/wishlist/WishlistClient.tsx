"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Gift, Plus, Trash2 } from "lucide-react";
import { Card, PageHeader } from "@/components/ui/Primitives";
import { withBasePath } from "@/lib/base-path";
import { cn } from "@/lib/utils";

interface WishlistRow {
  id: string;
  slug: string;
  orderIndex: number;
  title: string;
  priceLabel: string;
  minEur: number;
  maxEur: number;
  retailers: string;
  productUrl: string | null;
  specNote: string | null;
  status: "AVAILABLE" | "CLAIMED" | "RECEIVED";
  claimedBy: string | null;
  notes: string | null;
  isUserCreated: boolean;
}

interface WishlistDataProp {
  activeTrip: { id: string; title: string };
  items: WishlistRow[];
  summary: {
    totalItems: number;
    availableCount: number;
    claimedCount: number;
    receivedCount: number;
    minTotalEur: number;
    maxTotalEur: number;
  };
}

const DUTCH_INTRO = `Mijn grote plan: Zuidoost-Azië 2027! 🌏🎒
Van juli t/m oktober 2027 ga ik ruim 3 maanden solo backpacken door Thailand, Singapore, Indonesië, Cambodja, Vietnam en Laos, van tempels, grotten en nachttreinen tot vulkanen beklimmen en zeilen bij Komodo. De uitdaging: ik neem maar één 40L handbagage-rugzak mee voor de hele reis, dus alles moet superlicht en compact zijn (en vloeistoffen max. 100 ml).
Mocht je iets leuks willen geven voor mijn avontuur, dan kan ik de spullen hieronder écht goed gebruiken! Kleding, schoenen en mijn backpack pas en koop ik liever zelf, en liever geen cadeaubonnen zodat ik zo flexibel mogelijk blijf met shoppen. Een bijdrage aan mijn reis- of gearpotje is natuurlijk altijd top!`;

/**
 * Shareable Dutch Verlanglijstje (Wishlist) with 1-click copy text, claim/received tracking, and custom add.
 */
export function WishlistClient({ data }: { data: WishlistDataProp }) {
  const router = useRouter();
  const [items, setItems] = useState<WishlistRow[]>(data.items);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<WishlistRow | null>(null);
  const [claimerName, setClaimerName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    priceLabel: "€15–€25",
    retailers: "Bol.com, Bever",
    productUrl: "",
    specNote: "",
  });

  const availableCount = items.filter((i) => i.status === "AVAILABLE").length;
  const claimedCount = items.filter((i) => i.status === "CLAIMED").length;
  const receivedCount = items.filter((i) => i.status === "RECEIVED").length;

  const visibleItems = items.filter((i) => statusFilter === "ALL" || i.status === statusFilter);

  async function copyShareableText(): Promise<void> {
    const lines = [
      DUTCH_INTRO,
      "",
      ...items.map((item) => {
        const tag = item.status === "AVAILABLE" ? "" : ` [${item.status}]`;
        const link = item.productUrl ? ` (${item.productUrl})` : "";
        return `- ${item.title}: ${item.priceLabel} (${item.retailers})${link}${tag}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (error: unknown) {
      console.error("Failed to copy wishlist text:", error);
    }
  }

  async function updateItem(
    id: string,
    patch: { status?: WishlistRow["status"]; claimedBy?: string | null },
  ): Promise<void> {
    setBusyId(id);
    try {
      const res = await fetch(withBasePath(`/api/wishlist/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const json = (await res.json()) as { item: WishlistRow };
        setItems((prev) => prev.map((i) => (i.id === id ? json.item : i)));
        setClaimTarget(null);
        setClaimerName("");
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to update wishlist item:", error);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAdd(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!form.title.trim()) return;
    setBusyId("add");
    try {
      const res = await fetch(withBasePath("/api/wishlist"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          priceLabel: form.priceLabel.trim() || "TBD",
          retailers: form.retailers.trim(),
          productUrl: form.productUrl.trim() || null,
          specNote: form.specNote.trim() || null,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { item: WishlistRow };
        setItems((prev) => [...prev, json.item]);
        setForm({ title: "", priceLabel: "€15–€25", retailers: "Bol.com, Bever", productUrl: "", specNote: "" });
        setShowAdd(false);
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to create wishlist item:", error);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    setBusyId(id);
    try {
      const res = await fetch(withBasePath(`/api/wishlist/${id}`), { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== id));
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to delete wishlist item:", error);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verlanglijstje (Shareable Wishlist)"
        subtitle="Compact, lightweight gifts for the 40L one-bag setup — liquids max. 100 ml, no clothing/shoes/vouchers."
        actions={
          <>
            <button
              type="button"
              onClick={copyShareableText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-800 hover:bg-stone-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied Dutch Text!" : "Copy Shareable Text"}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-medium text-white hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </>
        }
      />

      {/* Intro Card */}
      <Card className="border-amber-200 bg-amber-50/60 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Gift className="h-5 w-5" />
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-stone-800">
            {DUTCH_INTRO}
          </p>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">Available</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-stone-950">{availableCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">Claimed</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700">{claimedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-600">Received</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700">{receivedCount}</p>
        </Card>
      </div>

      {/* Add Form */}
      {showAdd ? (
        <Card className="p-4">
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <input
              required
              placeholder="Item title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="rounded-xl border border-stone-200 px-3 py-2 sm:col-span-2"
            />
            <input
              placeholder="Price label (e.g., €15–€25)"
              value={form.priceLabel}
              onChange={(e) => setForm((f) => ({ ...f, priceLabel: e.target.value }))}
              className="rounded-xl border border-stone-200 px-3 py-2"
            />
            <input
              placeholder="Retailers (Bol.com, Bever...)"
              value={form.retailers}
              onChange={(e) => setForm((f) => ({ ...f, retailers: e.target.value }))}
              className="rounded-xl border border-stone-200 px-3 py-2"
            />
            <input
              type="url"
              placeholder="Direct product URL (optional)"
              value={form.productUrl}
              onChange={(e) => setForm((f) => ({ ...f, productUrl: e.target.value }))}
              className="rounded-xl border border-stone-200 px-3 py-2 sm:col-span-2"
            />
            <input
              placeholder="Spec / compact constraint note"
              value={form.specNote}
              onChange={(e) => setForm((f) => ({ ...f, specNote: e.target.value }))}
              className="rounded-xl border border-stone-200 px-3 py-2 sm:col-span-2"
            />
            <button
              type="submit"
              disabled={busyId === "add"}
              className="rounded-xl bg-stone-900 px-3 py-2 font-medium text-white hover:bg-stone-800"
            >
              Save Wishlist Item
            </button>
          </form>
        </Card>
      ) : null}

      {/* Filter Pills */}
      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
        {(
          [
            ["ALL", `All (${items.length})`],
            ["AVAILABLE", `Available (${availableCount})`],
            ["CLAIMED", `Claimed (${claimedCount})`],
            ["RECEIVED", `Received (${receivedCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={cn(
              "min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold",
              statusFilter === key
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Wishlist Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleItems.map((item) => (
          <Card
            key={item.id}
            className={cn(
              "flex flex-col justify-between border-l-4 p-5",
              item.status === "RECEIVED"
                ? "border-l-emerald-700 bg-emerald-50/40"
                : item.status === "CLAIMED"
                  ? "border-l-amber-500 bg-amber-50/40"
                  : "border-l-stone-500",
            )}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-md border border-stone-400 bg-stone-200 px-2.5 py-0.5 font-mono text-xs font-semibold text-stone-950">
                  {item.priceLabel}
                </span>
                <span
                  className={cn(
                    "rounded-md px-2.5 py-0.5 text-xs font-semibold",
                    item.status === "RECEIVED"
                      ? "bg-emerald-700 text-white"
                      : item.status === "CLAIMED"
                        ? "bg-amber-400 text-stone-950"
                        : "bg-stone-200 text-stone-900",
                  )}
                >
                  {item.status}
                  {item.claimedBy ? ` · ${item.claimedBy}` : ""}
                </span>
              </div>
              <h3 className="mt-2.5 font-serif text-lg font-semibold text-stone-950">{item.title}</h3>
              {item.specNote ? (
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-700">
                  {item.specNote}
                </p>
              ) : null}
              <p className="mt-2 text-xs font-medium text-stone-600">Retailers: {item.retailers}</p>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.status === "AVAILABLE" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => {
                      setClaimTarget(item);
                      setClaimerName("");
                    }}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                  >
                    Mark Claimed
                  </button>
                ) : null}
                {item.status !== "RECEIVED" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => updateItem(item.id, { status: "RECEIVED" })}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    Received
                  </button>
                ) : null}
                {item.status !== "AVAILABLE" ? (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => updateItem(item.id, { status: "AVAILABLE", claimedBy: null })}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50"
                  >
                    Reset
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {item.productUrl ? (
                  <a
                    href={item.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Product
                  </a>
                ) : null}
                {item.isUserCreated ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="text-rose-600 hover:text-rose-800"
                    aria-label="Delete wishlist item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Claim Modal */}
      {claimTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-[1px]"
          onClick={() => setClaimTarget(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm">
            <Card className="p-5 shadow-2xl">
              <h3 className="font-serif text-lg font-medium text-stone-900">Claim Gift Item</h3>
              <p className="mt-1 text-xs text-stone-600">{claimTarget.title}</p>
              <input
                type="text"
                autoFocus
                placeholder="Name (optional, e.g. Mom / Sam)"
                value={claimerName}
                onChange={(e) => setClaimerName(e.target.value)}
                className="mt-3 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-stone-400"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClaimTarget(null)}
                  className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === claimTarget.id}
                  onClick={() =>
                    updateItem(claimTarget.id, {
                      status: "CLAIMED",
                      claimedBy: claimerName.trim() || null,
                    })
                  }
                  className="rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
                >
                  Save Claimed
                </button>
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
