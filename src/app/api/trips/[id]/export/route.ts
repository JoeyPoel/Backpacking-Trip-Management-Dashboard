import { NextResponse } from "next/server";
import { exportTripPayload } from "@/server/services/trips";

/**
 * Exports a saved Trip tour as clean AI-readable JSON matching `tripImportSchema`.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const payload = await exportTripPayload(id);
    return NextResponse.json(payload);
  } catch (error: unknown) {
    console.error("GET /api/trips/[id]/export error:", error);
    const message = error instanceof Error ? error.message : "Failed to export trip";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
