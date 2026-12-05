import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { prisma } from "@/lib/prisma";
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

export const metadata: Metadata = {
  title: "SEA 2027 Solo Command Center",
  description:
    "Feasibility-audited personal trip management dashboard for Thailand, Malaysia, Singapore, and Indonesia (July 5 – September 22, 2027).",
};

/**
 * Root application layout loading Plus Jakarta Sans, Fraunces, and JetBrains Mono and wrapping pages in AppShell.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  let activePlanSlug = "master-77n";
  try {
    const active = await prisma.tripPlan.findFirst({
      where: { isActive: true },
      select: { slug: true },
    });
    if (active) {
      activePlanSlug = active.slug;
    }
  } catch (error: unknown) {
    console.error("RootLayout active plan lookup error:", error);
  }

  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans">
        <AppShell activePlanSlug={activePlanSlug}>{children}</AppShell>
      </body>
    </html>
  );
}
