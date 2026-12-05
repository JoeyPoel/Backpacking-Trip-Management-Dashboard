"use client";

import { useEffect, useState, type ReactNode } from "react";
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
 * Persistent desktop sidebar + mobile drawer + top command bar (`⌘K`, `+ Add`, Plan Switcher).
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
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-zinc-200 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-tight text-zinc-900">SEA 2027</p>
            <p className="font-mono text-[10px] text-zinc-500">Jul 5 – Sep 22 · Solo</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 p-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            Active Mode
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1">
            <button
              type="button"
              disabled={isSwitchingPlan}
              onClick={() => handlePlanSwitch("master-77n")}
              className={cn(
                "rounded-md py-1 font-mono text-[11px] font-medium transition-colors",
                activePlanSlug === "master-77n"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-900",
              )}
            >
              77n C1
            </button>
            <button
              type="button"
              disabled={isSwitchingPlan}
              onClick={() => handlePlanSwitch("alt-73n")}
              className={cn(
                "rounded-md py-1 font-mono text-[11px] font-medium transition-colors",
                activePlanSlug === "alt-73n"
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-500 hover:text-zinc-900",
              )}
            >
              73n e-VOA
            </button>
          </div>
          <p className="mt-2 font-mono text-[10px] text-zinc-400">
            ECB FX: 4 Dec 2026
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-zinc-900" />
                <span className="text-sm font-semibold">SEA 2027</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100"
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
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium",
                      active ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-zinc-200 pt-3">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => handlePlanSwitch("master-77n")}
                  className={cn(
                    "rounded-md py-1.5 font-mono text-xs font-medium",
                    activePlanSlug === "master-77n" ? "bg-white shadow-sm" : "text-zinc-500",
                  )}
                >
                  77n C1
                </button>
                <button
                  type="button"
                  onClick={() => handlePlanSwitch("alt-73n")}
                  className={cn(
                    "rounded-md py-1.5 font-mono text-xs font-medium",
                    activePlanSlug === "alt-73n" ? "bg-white shadow-sm" : "text-zinc-500",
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
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 sm:w-72"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="truncate">Search stops, ATMs, visas...</span>
              <kbd className="ml-auto hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-700 sm:inline-flex">
              {activePlanSlug === "alt-73n" ? "73n Plan B (B1 e-VOA)" : "77n Master (C1 e-Visa)"}
            </span>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-around border-t border-zinc-200 bg-white py-1.5 lg:hidden">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium",
                active ? "text-zinc-900" : "text-zinc-400",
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
