import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateScenarioToggleSchema } from "@/lib/validations";

/**
 * Toggles a modular budget scenario (`isEnabled`) or adjusts its delta within audited min/max bounds.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateScenarioToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const existing = await prisma.budgetScenarioToggle.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Toggle not found" }, { status: 404 });
    }

    let nextDelta = parsed.data.deltaEur;
    if (nextDelta !== undefined) {
      if (existing.minDeltaEur !== null && nextDelta < existing.minDeltaEur) {
        nextDelta = existing.minDeltaEur;
      }
      if (existing.maxDeltaEur !== null && nextDelta > existing.maxDeltaEur) {
        nextDelta = existing.maxDeltaEur;
      }
    }

    const toggle = await prisma.budgetScenarioToggle.update({
      where: { id },
      data: {
        ...(parsed.data.isEnabled !== undefined ? { isEnabled: parsed.data.isEnabled } : {}),
        ...(nextDelta !== undefined ? { deltaEur: nextDelta } : {}),
      },
    });
    return NextResponse.json({ toggle });
  } catch (error: unknown) {
    console.error("PATCH /api/budget/toggles/[id] error:", error);
    return NextResponse.json({ error: "Failed to update scenario toggle" }, { status: 500 });
  }
}
