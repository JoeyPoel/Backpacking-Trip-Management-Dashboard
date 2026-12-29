"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Backpack,
  CalendarDays,
  CheckSquare,
  CloudSun,
  Compass,
  Gift,
  LayoutDashboard,
  Link2,
  Map as MapIcon,
  MapPin,
  Menu,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { CommandSearchModal } from "@/components/modals/CommandSearchModal";
import { QuickAddModal } from "@/components/modals/QuickAddModal";
import { withBasePath } from "@/lib/base-path";
import { formatHumanRange, getCountryTheme } from "@/lib/destination-media";
import { cn } from "@/lib/utils";

export interface SavedTourSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  regionLabel: string;
  coverImage: string;
  outboundDate: string;
  returnDepartDate: string;
  fxReferenceDate: string;
  isActive: boolean;
  plans: Array<{
    id: string;
    slug: string;
    name: string;
    totalNights: number;
    isActive: boolean;
  }>;
  stages: Array<{
    id: string;
    countryCode: string;
    name: string;
    nights: number;
  }>;
  stopsCount: number;
  daysCount: number;
}

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/map", label: "Route Map (10 Layers)", icon: MapIcon },
  { href: "/itinerary", label: "Master Itinerary", icon: MapPin },
  { href: "/extras", label: "Extras & Flex Days", icon: Compass },
  { href: "/weather", label: "Weather Forecast", icon: CloudSun },
  { href: "/flights", label: "Flights & Transit", icon: Plane },
  { href: "/calendar", label: "Calendar & .ics", icon: CalendarDays },
  { href: "/todos", label: "To-Do & Audit", icon: CheckSquare },
  { href: "/risks", label: "Risks & Plan B", icon: ShieldAlert },
  { href: "/links", label: "Booking Links", icon: Link2 },
  { href: "/budget", label: "Budget & FX", icon: Wallet },
  { href: "/gear", label: "One-Bag Gear", icon: Backpack },
  { href: "/wishlist", label: "Wishlist (NL)", icon: Gift },
  { href: "/ai-studio", label: "AI Trip Studio", icon: Sparkles },
] as const;

/**
 * Persistent dark espresso sidebar (`bg-stone-950`) with Saved Tour switcher,
 * dynamic photographic trip header, country stage dots, mobile drawer, and top command strip.
 */
export function AppShell({
  activeTrip,
  allTrips,
  activePlanSlug,
  children,
}: {
  activeTrip: SavedTourSummary | null;
  allTrips: SavedTourSummary[];
  activePlanSlug: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [isSwitchingPlan, setIsSwitchingPlan] = useState(false);
  const [isSwitchingTrip, setIsSwitchingTrip] = useState(false);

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

  async function handlePlanSwitch(slug: string): Promise<void> {
    if (slug === activePlanSlug || isSwitchingPlan) return;
    setIsSwitchingPlan(true);
    try {
      const res = await fetch(withBasePath("/api/plans"), {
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

  async function handleTripSwitch(tripId: string): Promise<void> {
    if (!tripId || tripId === activeTrip?.id || isSwitchingTrip) return;
    setIsSwitchingTrip(true);
    try {
      const res = await fetch(withBasePath(`/api/trips/${tripId}/activate`), {
        method: "PATCH",
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (error: unknown) {
      console.error("Failed to switch saved tour:", error);
    } finally {
      setIsSwitchingTrip(false);
    }
  }

  const tripTitle = activeTrip?.title ?? "Trip Command Center";
  const coverImage = activeTrip?.coverImage || "/images/destinations/komodo-rinjani.png";
  const dateRange = activeTrip
    ? formatHumanRange(activeTrip.outboundDate, activeTrip.returnDepartDate)
    : "Plan & Execute";
  const stages = activeTrip?.stages ?? [];
  const plans = activeTrip?.plans ?? [];
  const activePlan = plans.find((p) => p.slug === activePlanSlug) ?? plans[0] ?? null;
  const isSeaMultiPlan = plans.length > 1;
  const totalNights =
    activePlan?.totalNights ?? stages.reduce((acc, s) => acc + s.nights, 0);

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      {/* Desktop Dark Espresso Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-800 bg-stone-950 text-stone-200 lg:flex">
        {/* Saved Tour Switcher */}
        <div className="border-b border-stone-800/80 px-3.5 pt-3 pb-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-stone-400">
              Saved Tour ({allTrips.length})
            </span>
            <Link
              href="/ai-studio"
              className="inline-flex items-center gap-1 rounded-md bg-stone-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 transition-colors hover:bg-stone-700"
            >
              <Plus className="h-2.5 w-2.5" /> Plan / Import
            </Link>
          </div>
          {allTrips.length > 0 ? (
            <select
              aria-label="Select saved tour"
              disabled={isSwitchingTrip}
              value={activeTrip?.id ?? ""}
              onChange={(e) => handleTripSwitch(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stone-800 bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-stone-100 outline-none focus:border-amber-400/70"
            >
              {allTrips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.stopsCount} stops)
                </option>
              ))}
            </select>
          ) : null}
        </div>

        {/* Photographic Trip Header Card */}
        <div className="p-3.5">
          <div className="relative overflow-hidden rounded-xl border border-stone-800 bg-stone-900">
            <Image
              src={withBasePath(coverImage)}
              alt={tripTitle}
              width={480}
              height={270}
              className="h-24 w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <div className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate font-serif text-sm font-medium tracking-tight text-white">
                  {tripTitle}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[10px] text-stone-300">
                {dateRange} · {stages.length} {stages.length === 1 ? "Country" : "Countries"}
              </p>
            </div>
          </div>

          {/* Dynamic Country Route Dot Bar */}
          {stages.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-1 rounded-lg border border-stone-800/80 bg-stone-900/70 px-2 py-1.5 font-mono text-[9.5px] text-stone-300">
              {stages.map((st, idx) => {
                const theme = getCountryTheme(st.countryCode, st.name);
                return (
                  <span key={st.id} className="inline-flex items-center gap-0.5">
                    {idx > 0 ? <span className="mr-0.5 text-stone-600">→</span> : null}
                    <span
                      style={{ backgroundColor: theme.dotHex }}
                      className="h-1.5 w-1.5 rounded-full"
                    />
                    <span>{st.countryCode}</span>
                  </span>
                );
              })}
            </div>
          ) : null}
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
          {isSeaMultiPlan ? (
            <>
              <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Active Trip Mode
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-stone-900 p-1">
                {plans.slice(0, 2).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    disabled={isSwitchingPlan}
                    onClick={() => handlePlanSwitch(pl.slug)}
                    className={cn(
                      "rounded-md py-1.5 font-mono text-[11px] font-medium transition-colors",
                      activePlanSlug === pl.slug
                        ? "bg-white text-stone-950 shadow-sm"
                        : "text-stone-400 hover:text-white",
                    )}
                  >
                    {pl.slug === "full-100n"
                      ? "100n + Flores"
                      : pl.slug === "core-94n"
                        ? "94n Core"
                        : `${pl.totalNights}n`}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-lg bg-stone-900 px-2.5 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Active Tour Summary
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-white">
                {totalNights}n · {activeTrip?.regionLabel ?? "Multi-Stop"}
              </p>
            </div>
          )}
          <p className="mt-2 font-mono text-[10px] text-stone-500">
            FX Ref: {activeTrip?.fxReferenceDate ?? "2026-12-04"}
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
            className="flex h-full w-72 flex-col bg-stone-950 p-4 text-stone-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-amber-400" />
                <span className="truncate font-serif text-base font-medium text-white">
                  {tripTitle}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1 text-stone-400 hover:bg-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {allTrips.length > 0 ? (
              <div className="mt-3">
                <select
                  aria-label="Select saved tour (mobile)"
                  disabled={isSwitchingTrip}
                  value={activeTrip?.id ?? ""}
                  onChange={(e) => {
                    handleTripSwitch(e.target.value);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full rounded-lg border border-stone-800 bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-stone-100"
                >
                  {allTrips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.stopsCount} stops)
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <nav className="mt-3 flex-1 space-y-1 overflow-y-auto">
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

            {isSeaMultiPlan ? (
              <div className="border-t border-stone-800 pt-3">
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-900 p-1">
                  {plans.slice(0, 2).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handlePlanSwitch(pl.slug)}
                      className={cn(
                        "rounded-md py-1.5 font-mono text-xs font-medium",
                        activePlanSlug === pl.slug
                          ? "bg-white text-stone-950 shadow-sm"
                          : "text-stone-400",
                      )}
                    >
                      {pl.slug === "full-100n"
                        ? "100n + Flores"
                        : pl.slug === "core-94n"
                          ? "94n Core"
                          : `${pl.totalNights}n`}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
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
              <span className="truncate">Search stops, transit, visas, tasks...</span>
              <kbd className="ml-auto hidden rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] text-stone-400 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-stone-700 sm:inline-flex">
              {isSeaMultiPlan
                ? activePlanSlug === "core-94n"
                  ? "94n Core · 6 Countries"
                  : "100n Full · +Flores"
                : `${totalNights}n · ${activeTrip?.regionLabel ?? tripTitle}`}
            </span>
            <Link
              href="/ai-studio"
              className="hidden items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 md:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>AI Studio</span>
            </Link>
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

        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 lg:pb-12">{children}</main>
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
