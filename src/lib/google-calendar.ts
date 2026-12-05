import { addDaysIso, buildEventDescription, type CalendarEventItem } from "./ics";

function compactDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

function compactDateTime(isoDate: string, hhmm: string): string {
  const cleanTime = hhmm.replace(/:/g, "").padEnd(4, "0").slice(0, 4);
  return `${compactDate(isoDate)}T${cleanTime}00`;
}

/**
 * Generates a pre-filled Google Calendar `action=TEMPLATE` URL with local IANA timezone,
 * location, booking URL, PNR, and operational warnings.
 */
export function buildGoogleCalendarUrl(event: CalendarEventItem): string {
  const params = new URLSearchParams();
  params.set("action", "TEMPLATE");
  params.set("text", event.title);

  if (event.isAllDay || !event.startTime) {
    const start = compactDate(event.startDate);
    const end = compactDate(addDaysIso(event.endDate, 1));
    params.set("dates", `${start}/${end}`);
  } else {
    const start = compactDateTime(event.startDate, event.startTime);
    const end = compactDateTime(event.endDate, event.endTime ?? event.startTime);
    params.set("dates", `${start}/${end}`);
    params.set("ctz", event.timezone);
  }

  if (event.location) {
    params.set("location", event.location);
  }

  const details = buildEventDescription(event);
  if (details) {
    params.set("details", details);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
