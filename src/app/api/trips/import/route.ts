import { NextResponse } from "next/server";
import { tripImportSchema } from "@/lib/trip-import-schema";
import { importTripPayload } from "@/server/services/trips";

/**
 * Validates and imports a complete AI-planned or JSON trip payload as a saved Trip tour.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = tripImportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid trip import JSON payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const result = await importTripPayload(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("POST /api/trips/import error:", error);
    const message = error instanceof Error ? error.message : "Failed to import trip";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
