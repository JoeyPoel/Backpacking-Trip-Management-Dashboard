import { getCalendarEvents } from "@/server/services/calendar";
import { CalendarClient } from "@/components/calendar/CalendarClient";

export const dynamic = "force-dynamic";

/**
 * Interactive Calendar & Google Calendar Export (`/calendar`) Server Component.
 */
export default async function CalendarPage() {
  const events = await getCalendarEvents({ scope: "full" });
  return <CalendarClient events={events} />;
}
