import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertToEur } from "@/lib/fx";
import { updateBudgetItemSchema } from "@/lib/validations";

/**
 * Updates actualPaidEur, local currency spend, isPaid flag, or notes on a BudgetItem.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateBudgetItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    let computedEur = parsed.data.actualPaidEur;
    if (
      computedEur === undefined &&
      parsed.data.actualLocalAmount !== undefined &&
      parsed.data.actualLocalAmount !== null &&
      parsed.data.actualLocalCurrency
    ) {
      computedEur = convertToEur(parsed.data.actualLocalAmount, parsed.data.actualLocalCurrency);
    }

    const item = await prisma.budgetItem.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(computedEur !== undefined ? { actualPaidEur: computedEur } : {}),
      },
    });
    return NextResponse.json({ item });
  } catch (error: unknown) {
    console.error("PATCH /api/budget/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to update budget item" }, { status: 500 });
  }
}

/**
 * Deletes a user-created BudgetItem.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const item = await prisma.budgetItem.findUnique({ where: { id } });
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    if (!item.isUserCreated) {
      return NextResponse.json({ error: "Cannot delete core audit budget line" }, { status: 400 });
    }
    await prisma.budgetItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/budget/items/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete budget item" }, { status: 500 });
  }
}
