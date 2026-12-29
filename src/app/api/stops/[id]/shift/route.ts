import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeStopPivot } from "@/lib/road-pivot";
import { shiftStopSchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Atomically shifts a stop's nights and adjusts affected downstream stops, itinerary day dates,
 * and country stage envelopes when plans change on the road.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = shiftStopSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const activeTrip = await getActiveTrip();
    const tripId = activeTrip.id;

    const allStops = await prisma.itineraryStop.findMany({
      where: { tripId },
      orderBy: { orderIndex: "asc" },
    });

    let pivot;
    try {
      pivot = computeStopPivot(allStops, id, parsed.data.action, parsed.data.days);
    } catch (pivotErr: unknown) {
      const msg = pivotErr instanceof Error ? pivotErr.message : "Could not shift stop.";
      return NextResponse.json({ error: msg }, { status: 409 });
    }

    const allDays = await prisma.itineraryDay.findMany({
      where: { tripId },
      orderBy: { date: "asc" },
    });
    const dayByDate = new Map(allDays.map((d) => [d.date, d]));

    await prisma.$transaction(async (tx) => {
      for (const u of pivot.stopUpdates) {
        await tx.itineraryStop.update({
          where: { id: u.id },
          data: {
            startDate: u.startDate,
            endDate: u.endDate,
            nights: u.nights,
            ...(u.bookingStatus ? { bookingStatus: u.bookingStatus } : {}),
          },
        });
      }

      for (const shift of pivot.dayShifts) {
        const dayRow = dayByDate.get(shift.fromDate);
        if (!dayRow) continue;
        const dt = new Date(`${shift.toDate}T00:00:00Z`);
        const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
        await tx.itineraryDay.update({
          where: { id: dayRow.id },
          data: {
            date: shift.toDate,
            dayOfWeek: weekdays[dt.getUTCDay()] ?? dayRow.dayOfWeek,
          },
        });
      }

      // Recalculate stage boundaries & night totals from updated stops
      const updatedStops = await tx.itineraryStop.findMany({
        where: { tripId },
        orderBy: { orderIndex: "asc" },
      });
      const stages = await tx.countryStage.findMany({ where: { tripId } });
      for (const st of stages) {
        const stageStops = updatedStops.filter((s) => s.stageId === st.id && s.bookingStatus !== "SKIPPED");
        if (stageStops.length === 0) continue;
        const entryDate = stageStops.reduce((min, s) => (s.startDate < min ? s.startDate : min), stageStops[0]!.startDate);
        const exitDate = stageStops.reduce((max, s) => (s.endDate > max ? s.endDate : max), stageStops[0]!.endDate);
        const nights = stageStops.reduce((acc, s) => acc + s.nights, 0);
        await tx.countryStage.update({
          where: { id: st.id },
          data: {
            entryDate,
            exitDate,
            nights,
            inclusiveCalendarDays: nights + 1,
          },
        });
      }

      if (parsed.data.reason && parsed.data.reason.trim().length > 0) {
        await tx.tripNote.create({
          data: {
            tripId,
            slug: `pivot-note-${Date.now()}`,
            title: `Plan Pivot: ${parsed.data.action}`,
            content: `${pivot.summary} Reason: ${parsed.data.reason.trim()}`,
            tagsJson: JSON.stringify(["pivot", "road"]),
            isPinned: true,
            sourceDoc: "User",
            isUserCreated: true,
          },
        });
      }
    });

    return NextResponse.json({
      summary: pivot.summary,
      affectedCount: pivot.affectedCount,
      stopUpdates: pivot.stopUpdates,
    });
  } catch (error: unknown) {
    console.error("POST /api/stops/[id]/shift error:", error);
    return NextResponse.json({ error: "Failed to shift itinerary stop" }, { status: 500 });
  }
}
