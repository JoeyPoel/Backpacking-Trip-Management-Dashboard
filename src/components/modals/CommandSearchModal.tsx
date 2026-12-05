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
      className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/40 p-4 pt-16 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-zinc-200 px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stops, Jerantut ATM, SRT #9, C1 visa, Puri Garden, Wanua..."
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="px-3 py-6 text-center text-xs text-zinc-500">
              Try searching: <span className="font-mono text-zinc-700">Jerantut</span>,{" "}
              <span className="font-mono text-zinc-700">Firefly</span>,{" "}
              <span className="font-mono text-zinc-700">Clean Friday</span>,{" "}
              <span className="font-mono text-zinc-700">Puri Garden</span>, or{" "}
              <span className="font-mono text-zinc-700">C1</span>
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
                    <span className="shrink-0 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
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
