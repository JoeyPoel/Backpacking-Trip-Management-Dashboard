import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createVaccinationSchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";
import { getVaccinationsData } from "@/server/services/vaccinations";

/**
 * Lists vaccination records and summary totals for the active trip.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const data = await getVaccinationsData();
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("GET /api/vaccinations error:", error);
    return NextResponse.json({ error: "Failed to load vaccinations" }, { status: 500 });
  }
}

/**
 * Creates a new user-defined vaccination or prevention record on the active trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createVaccinationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const activeTrip = await getActiveTrip();
    const existing = await prisma.vaccinationRecord.findMany({
      where: { tripId: activeTrip.id },
      select: { orderIndex: true },
    });
    const maxOrder = existing.reduce((max, row) => Math.max(max, row.orderIndex), 0);
    const slug = `vac-custom-${Date.now()}`;

    const item = await prisma.vaccinationRecord.create({
      data: {
        tripId: activeTrip.id,
        slug,
        orderIndex: maxOrder + 1,
        name: parsed.data.name,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: parsed.data.status,
        dosesRequired: parsed.data.dosesRequired,
        dosesCompleted: parsed.data.dosesCompleted,
        estimatedEur: parsed.data.estimatedEur,
        actualPaidEur: parsed.data.actualPaidEur ?? null,
        reimbursedEur: parsed.data.reimbursedEur ?? null,
        targetWindow: parsed.data.targetWindow,
        scheduledDate: parsed.data.scheduledDate || null,
        completedDate: parsed.data.completedDate || null,
        clinicName: parsed.data.clinicName || null,
        appliesToCountries: parsed.data.appliesToCountries,
        guidanceNote: parsed.data.guidanceNote,
        officialUrl: parsed.data.officialUrl || null,
        verificationStatus: "VERIFIED_IN_DOC",
        sourceDoc: "User Custom",
        notes: parsed.data.notes || null,
        isUserCreated: true,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/vaccinations error:", error);
    return NextResponse.json({ error: "Failed to create vaccination record" }, { status: 500 });
  }
}
