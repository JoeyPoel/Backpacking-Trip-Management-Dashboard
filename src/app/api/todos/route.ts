import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createTodoSchema } from "@/lib/validations";
import { getActiveTrip } from "@/server/services/trips";

/**
 * Lists all TodoTasks for the active Trip ordered by phase/due date.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const activeTrip = await getActiveTrip();
    const todos = await prisma.todoTask.findMany({
      where: { tripId: activeTrip.id },
      orderBy: [{ orderIndex: "asc" }, { dueDate: "asc" }],
    });
    return NextResponse.json({ todos });
  } catch (error: unknown) {
    console.error("GET /api/todos error:", error);
    return NextResponse.json({ error: "Failed to load tasks" }, { status: 500 });
  }
}

/**
 * Creates a user-defined TodoTask on the active Trip.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = createTodoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const activeTrip = await getActiveTrip();
    const maxOrder = await prisma.todoTask.aggregate({
      where: { tripId: activeTrip.id },
      _max: { orderIndex: true },
    });
    const todo = await prisma.todoTask.create({
      data: {
        tripId: activeTrip.id,
        slug: `user-todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderIndex: (maxOrder._max.orderIndex ?? 30) + 1,
        title: parsed.data.title,
        description: parsed.data.description,
        phase: parsed.data.phase,
        dueDate: parsed.data.dueDate ?? null,
        windowLabel: parsed.data.windowLabel,
        priority: parsed.data.priority,
        linkedUrl: parsed.data.linkedUrl || null,
        notes: parsed.data.notes ?? null,
        sourceDoc: "User",
        isUserCreated: true,
      },
    });
    return NextResponse.json({ todo }, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/todos error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
