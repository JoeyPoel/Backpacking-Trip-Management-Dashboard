import { NextResponse } from "next/server";
import { buildIcsCalendar } from "@/lib/ics";
import { getCalendarEvents, type CalendarExportScope } from "@/server/services/calendar";

const VALID_SCOPES: CalendarExportScope[] = ["full", "deadlines", "transit", "stage"];

/**
 * Downloads an RFC 5545 `.ics` file for direct Google Calendar / Apple Calendar import.
 * Supports `?scope=full|deadlines|transit|stage&country=TH|MY|SG|ID`.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const rawScope = (searchParams.get("scope") ?? "full") as CalendarExportScope;
    const scope: CalendarExportScope = VALID_SCOPES.includes(rawScope) ? rawScope : "full";
    const country = searchParams.get("country")?.toUpperCase() || undefined;

    const events = await getCalendarEvents({ scope, countryCode: country });
    const labelSuffix =
      scope === "stage" && country
        ? `Stage ${country}`
        : scope === "deadlines"
          ? "Pre-Trip Deadlines & T-72h"
          : scope === "transit"
            ? "Flights & Transit Only"
            : "Full 80-Day Trip";

    const icsContent = buildIcsCalendar(events, `SEA 2027 — ${labelSuffix}`);
    const filename =
      scope === "stage" && country
        ? `sea-2027-${country.toLowerCase()}.ics`
        : `sea-2027-${scope}.ics`;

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
