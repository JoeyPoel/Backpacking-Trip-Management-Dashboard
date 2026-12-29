import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell, type SavedTourSummary } from "@/components/layout/AppShell";
import { getActiveTrip, listTripsWithCounts } from "@/server/services/trips";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#1c1917",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Trip Command Center — Solo & AI Multi-Tour Planner",
  description:
    "Feasibility-audited multi-tour personal trip command center with AI tour planning, live JSON import/adjustment, itinerary timeline, and RFC 5545 calendar export.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SEA 2027",
  },
};

/**
 * Root application layout loading fonts, active Trip tour, and saved tour list for AppShell.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  let serializedTrips: SavedTourSummary[] = [];
  let activeTripSummary: SavedTourSummary | null = null;
  let activePlanSlug = "master-100n";

  try {
    const [activeTrip, allTrips] = await Promise.all([getActiveTrip(), listTripsWithCounts()]);
    serializedTrips = allTrips.map((t) => {
      const primaryPlan = t.plans.find((p) => p.isActive) ?? t.plans[0];
      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        subtitle: t.subtitle,
        regionLabel: t.regionLabel,
        coverImage: t.coverImage,
        outboundDate: primaryPlan?.outboundDate ?? t.stages[0]?.entryDate ?? "",
        returnDepartDate:
          primaryPlan?.returnDepartDate ?? t.stages[t.stages.length - 1]?.exitDate ?? "",
        fxReferenceDate: primaryPlan?.fxReferenceDate ?? "2026-12-04",
        isActive: t.isActive,
        plans: t.plans.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          totalNights: p.totalNights,
          isActive: p.isActive,
        })),
        stages: t.stages.map((s) => ({
          id: s.id,
          countryCode: s.countryCode,
          name: s.name,
          nights: s.nights,
        })),
        stopsCount: t._count.stops,
        daysCount: t._count.days,
      };
    });

    activeTripSummary =
      serializedTrips.find((t) => t.id === activeTrip.id) ?? serializedTrips[0] ?? null;
    const activePlan =
      activeTripSummary?.plans.find((p) => p.isActive) ?? activeTripSummary?.plans[0];
    if (activePlan) {
      activePlanSlug = activePlan.slug;
    }
  } catch (error: unknown) {
    console.error("RootLayout active trip lookup error:", error);
  }

  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans">
        <AppShell
          activeTrip={activeTripSummary}
          allTrips={serializedTrips}
          activePlanSlug={activePlanSlug}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
