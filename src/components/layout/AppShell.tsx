"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Backpack,
  CalendarDays,
  CheckSquare,
  Clock,
  CloudSun,
  Compass,
  Gift,
  LayoutDashboard,
  Link2,
  ListChecks,
  Map as MapIcon,
  MapPin,
  Menu,
  Navigation,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Syringe,
  Wallet,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { withBasePath } from "@/lib/base-path";
import { ServiceWorkerRegistrar } from "./ServiceWorkerRegistrar";
import { formatHumanRange, getCountryTheme } from "@/lib/destination-media";
import { cn } from "@/lib/utils";

const CommandSearchModal = dynamic(
  () => import("@/components/modals/CommandSearchModal").then((mod) => mod.CommandSearchModal),
  { ssr: false },
);
const QuickAddModal = dynamic(
  () => import("@/components/modals/QuickAddModal").then((mod) => mod.QuickAddModal),
  { ssr: false },
);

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

const NAV_GROUPS = [
  {
    label: "Explore & Route",
    items: [
      { href: "/today", label: "On the Road", icon: Navigation },
      { href: "/", label: "Command Center", icon: LayoutDashboard },
      { href: "/map", label: "Route Map", icon: MapIcon },
      { href: "/itinerary", label: "Master Itinerary", icon: MapPin },
      { href: "/pacing", label: "Nights & Travel", icon: Clock },
      { href: "/activities", label: "All Activities", icon: ListChecks },
      { href: "/extras", label: "Extras & Flex Days", icon: Compass },
      { href: "/weather", label: "Weather Forecast", icon: CloudSun },
    ],
  },
  {
    label: "Bookings & Safety",
    items: [
      { href: "/flights", label: "Flights & Transit", icon: Plane },
      { href: "/calendar", label: "Calendar & .ics", icon: CalendarDays },
      { href: "/todos", label: "To-Do & Audit", icon: CheckSquare },
      { href: "/vaccinations", label: "Vaccinations", icon: Syringe },
      { href: "/risks", label: "Risks & Plan B", icon: ShieldAlert },
      { href: "/links", label: "Booking Links", icon: Link2 },
    ],
  },
  {
    label: "Budget, Kit & AI",
    items: [
      { href: "/budget", label: "Budget & FX", icon: Wallet },
      { href: "/gear", label: "One-Bag Gear", icon: Backpack },
      { href: "/wishlist", label: "Wishlist (NL)", icon: Gift },
      { href: "/ai-studio", label: "AI Trip Studio", icon: Sparkles },
    ],
  },
] as const;

const MOBILE_BOTTOM_NAV = [
  { href: "/today", label: "Road", icon: Navigation },
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/map", label: "Map", icon: MapIcon },
  { href: "/itinerary", label: "Route", icon: MapPin },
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
      const result = await apiRequest("/api/plans", {
        method: "PATCH",
        body: { slug },
      });
      if (result.ok) {
        router.refresh();
      }
    } finally {
      setIsSwitchingPlan(false);
    }
  }

  async function handleTripSwitch(tripId: string): Promise<void> {
    if (!tripId || tripId === activeTrip?.id || isSwitchingTrip) return;
    setIsSwitchingTrip(true);
    try {
      const result = await apiRequest(`/api/trips/${tripId}/activate`, {
        method: "PATCH",
      });
      if (result.ok) {
        router.refresh();
      }
    } finally {
      setIsSwitchingTrip(false);
    }
  }

  const tripTitle = activeTrip?.title ?? "Trip Command Center";
  const coverImage = activeTrip?.coverImage || "/images/destinations/komodo-rinjani.webp";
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
    <div className="min-h-screen bg-[#E6E3DB] text-stone-900">
      {/* Desktop Dark Espresso Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-stone-800 bg-stone-950 text-stone-200 lg:flex">
        {/* Saved Tour Switcher */}
        <div className="border-b border-stone-800/80 px-4 pt-3.5 pb-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-stone-400">
              Saved Tour ({allTrips.length})
            </span>
            <Link
              href="/ai-studio"
              className="inline-flex items-center gap-1 rounded-md bg-stone-800 px-2 py-0.5 font-mono text-[11px] text-amber-300 transition-colors hover:bg-stone-700"
            >
              <Plus className="h-3 w-3" /> Plan / Import
            </Link>
          </div>
          {allTrips.length > 0 ? (
            <select
              aria-label="Select saved tour"
              disabled={isSwitchingTrip}
              value={activeTrip?.id ?? ""}
              onChange={(e) => handleTripSwitch(e.target.value)}
              className="mt-2 w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-2 text-xs font-medium text-stone-100 outline-none focus:border-amber-400/70"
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
        <div className="px-4 pt-3.5 pb-2.5">
          <div className="relative overflow-hidden rounded-xl border border-stone-800 bg-stone-900">
            <Image
              src={withBasePath(coverImage)}
              alt={tripTitle}
              width={480}
              height={270}
              className="h-24 w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3">
              <div className="flex items-center gap-1.5">
                <Compass className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="truncate font-serif text-[15px] font-medium tracking-tight text-white">
                  {tripTitle}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[11px] text-stone-300">
                {dateRange} · {stages.length} {stages.length === 1 ? "Country" : "Countries"}
              </p>
            </div>
          </div>

          {/* Dynamic Country Route Dot Bar */}
          {stages.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg border border-stone-800/80 bg-stone-900/80 px-2.5 py-1.5 font-mono text-[10.5px] text-stone-200">
              {stages.map((st, idx) => {
                const theme = getCountryTheme(st.countryCode, st.name);
                return (
                  <span key={st.id} className="inline-flex items-center gap-1">
                    {idx > 0 ? <span className="mr-0.5 text-stone-500">→</span> : null}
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

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-2">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-stone-400">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] transition-all",
                        active
                          ? "bg-white font-semibold text-stone-950 shadow-sm"
                          : "font-medium text-stone-200 hover:bg-stone-800/80 hover:text-white",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-stone-800 p-4">
          {isSeaMultiPlan ? (
            <>
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-stone-400">
                Active Trip Mode
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-stone-900 p-1">
                {plans.slice(0, 2).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    disabled={isSwitchingPlan}
                    onClick={() => handlePlanSwitch(pl.slug)}
                    className={cn(
                      "rounded-md py-1.5 font-mono text-xs font-medium transition-colors",
                      activePlanSlug === pl.slug
                        ? "bg-white text-stone-950 shadow-sm"
                        : "text-stone-300 hover:text-white",
                    )}
                  >
                      {pl.slug === "master-100n" ? "100n Master" : `${pl.totalNights}n`}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-lg bg-stone-900 px-3 py-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-stone-400">
                Active Tour Summary
              </p>
              <p className="mt-0.5 truncate font-mono text-xs font-medium text-white">
                {totalNights}n · {activeTrip?.regionLabel ?? "Multi-Stop"}
              </p>
            </div>
          )}
          <p className="mt-2 font-mono text-[11px] text-stone-400">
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
            className="flex h-full w-[85vw] max-w-80 flex-col bg-stone-950 p-4 text-stone-200 shadow-2xl"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl text-stone-300 hover:bg-stone-800"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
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

            <nav className="mt-4 flex-1 space-y-4 overflow-y-auto">
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-1.5 px-3 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-stone-400">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm",
                            active
                              ? "bg-white font-semibold text-stone-950"
                              : "font-medium text-stone-200 hover:bg-stone-800/80",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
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
                        {pl.slug === "master-100n" ? "100n Master" : `${pl.totalNights}n`}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2.5 border-b border-stone-300 bg-[#E6E3DB]/95 px-3.5 backdrop-blur sm:h-16 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-900 hover:bg-stone-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-700 shadow-sm hover:border-stone-400 hover:text-stone-950 sm:w-96 sm:flex-none sm:px-3.5"
            >
              <Search className="h-4 w-4 shrink-0 text-stone-600" />
              <span className="truncate">Search stops, visas, tasks...</span>
              <kbd className="ml-auto hidden rounded border border-stone-300 bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-stone-700 sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-stone-900 sm:inline-flex">
              {`${totalNights}n · ${activeTrip?.regionLabel ?? tripTitle}`}
            </span>
            <Link
              href="/ai-studio"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-900 hover:bg-stone-50 md:inline-flex"
            >
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>AI Studio</span>
            </Link>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 text-sm font-semibold text-white shadow-sm hover:bg-stone-800"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-8 sm:py-7 lg:pb-14">{children}</main>
      </div>

      {/* Mobile Thumb-Zone Bottom Dock (5 slots incl. Menu drawer trigger) */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center gap-1 border-t border-stone-300 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_14px_rgba(28,25,23,0.08)] backdrop-blur lg:hidden">
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              className={cn(
                "flex min-h-[48px] touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition-colors",
                active ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100",
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold text-stone-700 transition-colors hover:bg-stone-100"
          aria-label="Open full menu"
        >
          <Menu className="h-4.5 w-4.5" />
          <span>Menu</span>
        </button>
      </nav>

      {searchOpen ? (
        <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      ) : null}
      {quickAddOpen ? (
        <QuickAddModal isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      ) : null}
      <ServiceWorkerRegistrar />
    </div>
  );
}
