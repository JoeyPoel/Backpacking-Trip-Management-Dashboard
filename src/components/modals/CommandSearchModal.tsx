"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { withBasePath } from "@/lib/base-path";

interface SearchHit {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  href: string;
}

/**
 * Global `⌘K` / `Ctrl+K` Command Search modal across stops, days, flights, transit, todos, links, risks, budget, and notes.
 */
export function CommandSearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
      return;
    }

    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    const handle = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(withBasePath(`/api/search?q=${encodeURIComponent(trimmed)}`));
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchHit[] };
          setResults(data.results ?? []);
        }
      } catch (error: unknown) {
        console.error("Command search error:", error);
      } finally {
        setIsLoading(false);
      }
    }, 180);

    return () => clearTimeout(handle);
  }, [isOpen, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 backdrop-blur-[2px] sm:items-start sm:p-4 sm:pt-16"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-stone-300 bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-stone-200 px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-stone-600" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Komodo, Ha Giang, Rinjani, Angkor, TDAC, DLI..."
            className="min-h-[38px] w-full bg-transparent text-sm text-stone-950 placeholder:text-stone-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 hover:text-stone-950"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {!query.trim() ? (
            <div className="px-3 py-6 text-center text-xs text-stone-600">
              Try searching: <span className="font-mono font-semibold text-stone-900">Komodo</span>,{" "}
              <span className="font-mono font-semibold text-stone-900">Ha Giang</span>,{" "}
              <span className="font-mono font-semibold text-stone-900">Rinjani</span>,{" "}
              <span className="font-mono font-semibold text-stone-900">Angkor</span>,{" "}
              <span className="font-mono font-semibold text-stone-900">TDAC</span>, or{" "}
              <span className="font-mono font-semibold text-stone-900">DLI</span>
            </div>
          ) : isLoading ? (
            <div className="px-3 py-6 text-center text-xs text-zinc-500">Searching...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-zinc-500">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {results.map((hit) => (
                <li key={`${hit.kind}-${hit.id}`}>
                  <Link
                    href={hit.href}
                    onClick={onClose}
                    className="flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-zinc-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">{hit.title}</p>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">{hit.subtitle}</p>
                    </div>
                    <span className="shrink-0 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-xs font-medium text-zinc-600">
                      {hit.kind}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
