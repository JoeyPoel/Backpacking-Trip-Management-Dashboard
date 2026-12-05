import type { GearItem, Prisma } from "@prisma/client";
import { computeGearTelemetry } from "@/lib/gear";
import { prisma } from "@/lib/prisma";
import { getActiveTrip } from "@/server/services/trips";
import { seedGear } from "../../../prisma/seeds/gear";

export interface DashboardGearSummary {
  packedCount: number;
  ownedCount: number;
  orderedCount: number;
  toBuyCount: number;
  totalCount: number;
  inBagWeightKg: number;
  inBagVolumeLiters: number;
  remainingSpendBudgetEur: number;
  remainingSpendMidEur: number;
  actualPaidEur: number;
  projectedSpendBudgetEur: number;
  projectedSpendMidEur: number;
}

/**
 * Computes compact one-bag readiness & shopping spend totals for Dashboard & Budget widgets.
 */
export async function getGearSummaryForTrip(tripId: string): Promise<DashboardGearSummary> {
  const items = await prisma.gearItem.findMany({
    where: { tripId },
    orderBy: { orderIndex: "asc" },
  });

  const budgetTelemetry = computeGearTelemetry(items, { pricingTier: "BUDGET" });
  const midTelemetry = computeGearTelemetry(items, { pricingTier: "MID_RANGE" });

  return {
    packedCount: budgetTelemetry.packedCount,
    ownedCount: budgetTelemetry.ownedCount,
    orderedCount: budgetTelemetry.orderedCount,
    toBuyCount: budgetTelemetry.toBuyCount,
    totalCount: budgetTelemetry.totalCount,
    inBagWeightKg: budgetTelemetry.inBagWeightKg,
    inBagVolumeLiters: budgetTelemetry.inBagVolumeLiters,
    remainingSpendBudgetEur: budgetTelemetry.stillToBuyEur,
    remainingSpendMidEur: midTelemetry.stillToBuyEur,
    actualPaidEur: budgetTelemetry.actualPaidEur,
    projectedSpendBudgetEur: budgetTelemetry.projectedGearSpendEur,
    projectedSpendMidEur: midTelemetry.projectedGearSpendEur,
  };
}

/**
 * Fetches full One-Bag Gear items, Leave-at-Home exclusions, and telemetry for the active Trip.
 */
export async function getGearData() {
  const activeTrip = await getActiveTrip();
  const [items, exclusions] = await Promise.all([
    prisma.gearItem.findMany({
      where: { tripId: activeTrip.id },
      orderBy: [{ orderIndex: "asc" }, { name: "asc" }],
    }),
    prisma.gearExclusion.findMany({
      where: { tripId: activeTrip.id },
      orderBy: { orderIndex: "asc" },
    }),
  ]);

  const budgetTelemetry = computeGearTelemetry(items, { pricingTier: "BUDGET" });
  const midTelemetry = computeGearTelemetry(items, { pricingTier: "MID_RANGE" });

  return {
    activeTrip,
    items,
    exclusions,
    budgetTelemetry,
    midTelemetry,
  };
}

/**
 * Creates a custom GearItem scoped to the active Trip.
 */
export async function createGearItem(data: {
  name: string;
  category: GearItem["category"];
  status: GearItem["status"];
  selectedTier: GearItem["selectedTier"];
  quantity: number;
  wornOnTransit: boolean;
  estimatedVolumeLiters: number;
  estimatedWeightGrams: number;
  budgetPriceEur: number;
  midRangePriceEur?: number;
  actualPaidEur?: number | null;
  includedInMainBudget: boolean;
  isEssential: boolean;
  retailerName?: string | null;
  purchaseUrl?: string | null;
  altPurchaseUrl?: string | null;
  linkStatus: GearItem["linkStatus"];
  imageUrl?: string | null;
  whyNeededNote: string;
  tripTags: string[];
  notes?: string | null;
}) {
  const activeTrip = await getActiveTrip();
  const maxOrder = await prisma.gearItem.aggregate({
    where: { tripId: activeTrip.id },
    _max: { orderIndex: true },
  });

  const cleanPurchaseUrl = data.purchaseUrl?.trim() ? data.purchaseUrl.trim() : null;
  const cleanAltUrl = data.altPurchaseUrl?.trim() ? data.altPurchaseUrl.trim() : null;
  const cleanImageUrl = data.imageUrl?.trim() ? data.imageUrl.trim() : null;

  return prisma.gearItem.create({
    data: {
      tripId: activeTrip.id,
      slug: `user-gear-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderIndex: (maxOrder._max.orderIndex ?? 29) + 1,
      name: data.name,
      category: data.category,
      status: data.status,
      selectedTier: data.selectedTier,
      quantity: data.quantity,
      wornOnTransit: data.wornOnTransit,
      estimatedVolumeLiters: data.estimatedVolumeLiters,
      estimatedWeightGrams: data.estimatedWeightGrams,
      budgetPriceEur: data.budgetPriceEur,
      midRangePriceEur: data.midRangePriceEur ?? data.budgetPriceEur,
      actualPaidEur: data.actualPaidEur ?? null,
      includedInMainBudget: data.includedInMainBudget,
      isEssential: data.isEssential,
      retailerName: data.retailerName?.trim() || null,
      purchaseUrl: cleanPurchaseUrl,
      altPurchaseUrl: cleanAltUrl,
      linkStatus: cleanPurchaseUrl ? data.linkStatus : "USER_CUSTOM",
      imageUrl: cleanImageUrl,
      whyNeededNote: data.whyNeededNote,
      tripTags: JSON.stringify(data.tripTags),
      notes: data.notes ?? null,
      isUserCreated: true,
    },
  });
}

/**
 * Updates fields on an existing GearItem (status, wornOnTransit, weight/volume, actual paid, link, image).
 */
export async function updateGearItem(
  id: string,
  patch: {
    name?: string;
    category?: GearItem["category"];
    status?: GearItem["status"];
    selectedTier?: GearItem["selectedTier"];
    quantity?: number;
    wornOnTransit?: boolean;
    estimatedVolumeLiters?: number;
    estimatedWeightGrams?: number;
    budgetPriceEur?: number;
    midRangePriceEur?: number;
    actualPaidEur?: number | null;
    retailerName?: string | null;
    purchaseUrl?: string | null;
    altPurchaseUrl?: string | null;
    linkStatus?: GearItem["linkStatus"];
    imageUrl?: string | null;
    notes?: string | null;
  },
) {
  const data: Prisma.GearItemUpdateInput = {};

  if (patch.name !== undefined) data.name = patch.name;
  if (patch.category !== undefined) data.category = patch.category;
  if (patch.status !== undefined) data.status = patch.status;
  if (patch.selectedTier !== undefined) data.selectedTier = patch.selectedTier;
  if (patch.quantity !== undefined) data.quantity = patch.quantity;
  if (patch.wornOnTransit !== undefined) data.wornOnTransit = patch.wornOnTransit;
  if (patch.estimatedVolumeLiters !== undefined) {
    data.estimatedVolumeLiters = patch.estimatedVolumeLiters;
  }
  if (patch.estimatedWeightGrams !== undefined) {
    data.estimatedWeightGrams = patch.estimatedWeightGrams;
  }
  if (patch.budgetPriceEur !== undefined) data.budgetPriceEur = patch.budgetPriceEur;
  if (patch.midRangePriceEur !== undefined) data.midRangePriceEur = patch.midRangePriceEur;
  if (patch.actualPaidEur !== undefined) data.actualPaidEur = patch.actualPaidEur;
  if (patch.retailerName !== undefined) {
    data.retailerName = patch.retailerName?.trim() || null;
  }
  if (patch.purchaseUrl !== undefined) {
    data.purchaseUrl = patch.purchaseUrl?.trim() || null;
  }
  if (patch.altPurchaseUrl !== undefined) {
    data.altPurchaseUrl = patch.altPurchaseUrl?.trim() || null;
  }
  if (patch.linkStatus !== undefined) data.linkStatus = patch.linkStatus;
  if (patch.imageUrl !== undefined) {
    data.imageUrl = patch.imageUrl?.trim() || null;
  }
  if (patch.notes !== undefined) data.notes = patch.notes;

  return prisma.gearItem.update({
    where: { id },
    data,
  });
}

/**
 * Deletes a GearItem by ID.
 */
export async function deleteGearItem(id: string) {
  return prisma.gearItem.delete({ where: { id } });
}

/**
 * Clones the flagship 29-item 40L One-Bag Starter Kit + 6 exclusions onto the active Trip.
 */
export async function cloneStarterKitToActiveTrip() {
  const activeTrip = await getActiveTrip();
  await seedGear(prisma, activeTrip.id);
  return getGearData();
}
