import type { PrismaClient } from "@prisma/client";
import { createLocalDbClient } from "@/lib/local-db";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Shared local JSON-backed client (`data/trip-store.json`) implementing the PrismaClient
 * interface used across services and API routes — instant local loads with zero database needed.
 */
export const prisma: PrismaClient = globalForPrisma.prisma ?? createLocalDbClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
