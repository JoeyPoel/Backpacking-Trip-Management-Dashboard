import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { prisma } from "@/lib/prisma";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SEA 2027 Solo Command Center",
  description:
    "Feasibility-audited personal trip management dashboard for Thailand, Malaysia, Singapore, and Indonesia (July 5 – September 22, 2027).",
};

export const dynamic = "force-dynamic";

/**
 * Root application layout loading Inter + JetBrains Mono and wrapping pages in AppShell.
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
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans">
        <AppShell activePlanSlug={activePlanSlug}>{children}</AppShell>
      </body>
    </html>
  );
}
