import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateRiskSchema } from "@/lib/validations";

/**
 * Updates RiskAndPlanB monitoring status or user notes.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateRiskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const risk = await prisma.riskAndPlanB.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ risk });
  } catch (error: unknown) {
    console.error("PATCH /api/risks/[id] error:", error);
    return NextResponse.json({ error: "Failed to update risk" }, { status: 500 });
  }
}
