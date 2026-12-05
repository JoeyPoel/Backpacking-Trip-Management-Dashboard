import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateTodoSchema } from "@/lib/validations";

/**
 * Updates status, bookingRef, priority, or notes on a TodoTask.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateTodoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const todo = await prisma.todoTask.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ todo });
  } catch (error: unknown) {
    console.error("PATCH /api/todos/[id] error:", error);
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

/**
 * Deletes a TodoTask.
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    await prisma.todoTask.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error: unknown) {
    console.error("DELETE /api/todos/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}
