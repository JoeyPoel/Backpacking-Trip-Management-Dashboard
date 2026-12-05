import { VerificationStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertToEur, formatLocalCurrency } from "@/lib/fx";
import { createBudgetItemSchema } from "@/lib/validations";

/**
 * Creates a user-logged BudgetItem with automatic ECB Dec 4, 2026 currency conversion.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createBudgetItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const eurConverted = convertToEur(parsed.data.localAmount, parsed.data.localCurrency);
    const maxOrder = await prisma.budgetItem.aggregate({ _max: { orderIndex: true } });

    const item = await prisma.budgetItem.create({
      data: {
        slug: `user-budget-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderIndex: (maxOrder._max.orderIndex ?? 39) + 1,
        pillar: parsed.data.pillar,
        title: parsed.data.title,
        countryCode: parsed.data.countryCode ?? null,
        localPriceText: formatLocalCurrency(parsed.data.localAmount, parsed.data.localCurrency),
        localAmount: parsed.data.localAmount,
        localCurrency: parsed.data.localCurrency,
        plannedEur: parsed.data.plannedEur ?? eurConverted,
        actualPaidEur: parsed.data.isPaid ? (parsed.data.actualPaidEur ?? eurConverted) : null,
        actualLocalAmount: parsed.data.isPaid ? parsed.data.localAmount : null,
        actualLocalCurrency: parsed.data.isPaid ? parsed.data.localCurrency : null,
        isPaid: parsed.data.isPaid,
        verificationStatus: VerificationStatus.ESTIMATE_IN_DOC,
        notes: parsed.data.notes ?? null,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/budget/items error:", error);
    return NextResponse.json({ error: "Failed to log expense" }, { status: 500 });
  }
}
