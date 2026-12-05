import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createNoteSchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Lists all TripNotes for the active Trip ordered by pinned status and recent updates.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const activeTrip = await getActiveTrip();
    const notes = await prisma.tripNote.findMany({
      where: { tripId: activeTrip.id },
      orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ notes });
  } catch (error: unknown) {
    console.error("GET /api/notes error:", error);
    return NextResponse.json({ error: "Failed to load notes" }, { status: 500 });
  }
}

/**
 * Creates a user TripNote on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createNoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activeTrip = await getActiveTrip();
    const note = await prisma.tripNote.create({
      data: {
        tripId: activeTrip.id,
        slug: `user-note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: parsed.data.title,
        content: parsed.data.content,
        tagsJson: JSON.stringify(parsed.data.tags),
        isPinned: parsed.data.isPinned,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ note }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/notes error:", error);
    return NextResponse.json({ error: "Failed to create note" }, { status: 500 });
  }
}
