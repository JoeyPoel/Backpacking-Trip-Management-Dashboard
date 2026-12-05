"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  Compass,
  LayoutDashboard,
  Link2,
  MapPin,
  Menu,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  Wallet,
  X,
} from "lucide-react";
import { CommandSearchModal } from "@/components/modals/CommandSearchModal";
import { QuickAddModal } from "@/components/modals/QuickAddModal";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/itinerary", label: "Master Itinerary", icon: MapPin },
  { href: "/flights", label: "Flights & Transit", icon: Plane },
  { href: "/calendar", label: "Calendar & .ics", icon: CalendarDays },
  { href: "/todos", label: "To-Do & Audit", icon: CheckSquare },
  { href: "/risks", label: "Risks & Plan B", icon: ShieldAlert },
  { href: "/links", label: "Booking Links", icon: Link2 },
  { href: "/budget", label: "Budget & FX", icon: Wallet },
] as const;

/**
 * Persistent dark espresso sidebar (`bg-stone-950`) with photographic trip badge,
 * mobile drawer, bottom bar, and top command strip (`⌘K`, `+ Add`, Plan Switcher).
 */
export function AppShell({
  activePlanSlug,
  children,
}: {
  activePlanSlug: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [isSwitchingPlan, setIsSwitchingPlan] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handlePlanSwitch(slug: "master-77n" | "alt-73n"): Promise<void> {
    if (slug === activePlanSlug || isSwitchingPlan) return;
    setIsSwitchingPlan(true);
    try {
      const res = await fetch("/api/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to switch plan:", error);
    } finally {
      setIsSwitchingPlan(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      {/* Desktop Dark Espresso Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-800 bg-stone-950 text-stone-200 lg:flex">
        {/* Photographic Trip Header Card */}
        <div className="p-3.5">
          <div className="relative overflow-hidden rounded-xl border border-stone-800 bg-stone-900">
            <Image
              src="/images/destinations/komodo-rinjani.png"
              alt="Komodo archipelago expedition"
              width={480}
              height={270}
              className="h-24 w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <div className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-serif text-sm font-medium tracking-tight text-white">
                  SEA 2027 Solo
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-stone-300">
                Jul 5 – Sep 22 · 4 Countries
              </p>
            </div>
          </div>

          {/* 4-Country Route Dot Bar */}
          <div className="mt-2.5 flex items-center justify-between rounded-lg border border-stone-800/80 bg-stone-900/70 px-2.5 py-1.5 text-[10px] font-mono text-stone-400">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> TH
            </span>
            <span className="text-stone-600">→</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> MY
            </span>
            <span className="text-stone-600">→</span>
            <span className="inline-flex items-center gap-1 text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" /> SG
            </span>
            <span className="text-stone-600">→</span>
            <span className="inline-flex items-center gap-1 text-orange-300">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400" /> ID
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-all",
                  active
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-300 hover:bg-stone-900 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-stone-800 p-3.5">
          <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
            Active Trip Mode
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-stone-900 p-1">
            <button
              type="button"
              disabled={isSwitchingPlan}
              onClick={() => handlePlanSwitch("master-77n")}
              className={cn(
                "rounded-md py-1.5 font-mono text-[11px] font-medium transition-colors",
                activePlanSlug === "master-77n"
                  ? "bg-white text-stone-950 shadow-sm"
                  : "text-stone-400 hover:text-white",
              )}
            >
              77n C1
            </button>
            <button
              type="button"
              disabled={isSwitchingPlan}
              onClick={() => handlePlanSwitch("alt-73n")}
              className={cn(
                "rounded-md py-1.5 font-mono text-[11px] font-medium transition-colors",
                activePlanSlug === "alt-73n"
                  ? "bg-white text-stone-950 shadow-sm"
                  : "text-stone-400 hover:text-white",
              )}
            >
              73n e-VOA
            </button>
          </div>
          <p className="mt-2 font-mono text-[10px] text-stone-500">
            ECB FX Spot: 4 Dec 2026
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="flex h-full w-68 flex-col bg-stone-950 p-4 text-stone-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-amber-400" />
                <span className="font-serif text-base font-medium text-white">SEA 2027</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1 text-stone-400 hover:bg-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-3 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium",
                      active ? "bg-white text-stone-950" : "text-stone-300 hover:bg-stone-900",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-stone-800 pt-3">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-900 p-1">
                <button
                  type="button"
                  onClick={() => handlePlanSwitch("master-77n")}
                  className={cn(
                    "rounded-md py-1.5 font-mono text-xs font-medium",
                    activePlanSlug === "master-77n" ? "bg-white text-stone-950 shadow-sm" : "text-stone-400",
                  )}
                >
                  77n C1
                </button>
                <button
                  type="button"
                  onClick={() => handlePlanSwitch("alt-73n")}
                  className={cn(
                    "rounded-md py-1.5 font-mono text-xs font-medium",
                    activePlanSlug === "alt-73n" ? "bg-white text-stone-950 shadow-sm" : "text-stone-400",
                  )}
                >
                  73n e-VOA
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-stone-200/80 bg-[#F7F6F2]/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-700 hover:bg-stone-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-500 shadow-[0_1px_2px_rgba(28,25,23,0.03)] hover:border-stone-300 hover:text-stone-800 sm:w-80"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="truncate">Search stops, Jerantut ATM, visas...</span>
              <kbd className="ml-auto hidden rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] text-stone-400 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-stone-700 sm:inline-flex">
              {activePlanSlug === "alt-73n" ? "73n Plan B · B1 e-VOA" : "77n Master · C1 e-Visa"}
            </span>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-stone-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-stone-200 bg-white/95 py-1.5 backdrop-blur lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium",
                active ? "text-stone-950" : "text-stone-400",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <QuickAddModal isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
