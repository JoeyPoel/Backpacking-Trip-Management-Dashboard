import { NextResponse } from "next/server";
import { buildIcsCalendar } from "@/lib/ics";
import { getCalendarEvents, type CalendarExportScope } from "@/server/services/calendar";
import { getActiveTrip } from "@/server/services/trips";

const VALID_SCOPES: CalendarExportScope[] = ["full", "deadlines", "transit", "stage"];

/**
 * Downloads an RFC 5545 `.ics` file for the active Trip for Google Calendar / Apple Calendar import.
 * Supports `?scope=full|deadlines|transit|stage&country=<ISO2>`.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const rawScope = (searchParams.get("scope") ?? "full") as CalendarExportScope;
    const scope: CalendarExportScope = VALID_SCOPES.includes(rawScope) ? rawScope : "full";
    const country = searchParams.get("country")?.toUpperCase() || undefined;

    const [activeTrip, events] = await Promise.all([
      getActiveTrip(),
      getCalendarEvents({ scope, countryCode: country }),
    ]);

    const labelSuffix =
      scope === "stage" && country
        ? `Stage ${country}`
        : scope === "deadlines"
          ? "Pre-Trip Deadlines & Reminders"
          : scope === "transit"
            ? "Flights & Transit Only"
            : "Full Itinerary";

    const icsContent = buildIcsCalendar(events, `${activeTrip.title} — ${labelSuffix}`);
    const filename =
      scope === "stage" && country
        ? `${activeTrip.slug}-${country.toLowerCase()}.ics`
        : `${activeTrip.slug}-${scope}.ics`;

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: unknown) {
    console.error("GET /api/calendar/ics error:", error);
    return NextResponse.json({ error: "Failed to generate ICS calendar" }, { status: 500 });
  }
}
