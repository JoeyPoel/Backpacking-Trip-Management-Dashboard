import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateVaccinationSchema } from "@/lib/validations";

/**
 * Updates status, dose count, dates, clinic, paid/reimbursed amounts, or notes on a VaccinationRecord.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateVaccinationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const item = await prisma.vaccinationRecord.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.officialUrl !== undefined
          ? { officialUrl: parsed.data.officialUrl || null }
          : {}),
        ...(parsed.data.scheduledDate !== undefined
          ? { scheduledDate: parsed.data.scheduledDate || null }
          : {}),
        ...(parsed.data.completedDate !== undefined
          ? { completedDate: parsed.data.completedDate || null }
          : {}),
        ...(parsed.data.clinicName !== undefined
          ? { clinicName: parsed.data.clinicName || null }
          : {}),
        ...(parsed.data.notes !== undefined
          ? { notes: parsed.data.notes || null }
          : {}),
      },
    });

    return NextResponse.json({ item });
  } catch (error: unknown) {
    console.error("PATCH /api/vaccinations/[id] error:", error);
    return NextResponse.json({ error: "Failed to update vaccination record" }, { status: 500 });
  }
}

/**
 * Deletes a VaccinationRecord by id.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.vaccinationRecord.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/vaccinations/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete vaccination record" }, { status: 500 });
  }
}
