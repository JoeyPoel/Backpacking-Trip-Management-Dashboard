export type CalendarEventCategory =
  | "FLIGHT"
  | "TRANSIT"
  | "STAY"
  | "ACTIVITY"
  | "DEADLINE"
  | "WARNING";

export interface CalendarEventItem {
  id: string;
  uid: string;
  title: string;
  category: CalendarEventCategory;
  countryCode: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (inclusive for display; converted to exclusive for all-day ICS)
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  isAllDay: boolean;
  timezone: string;
  location?: string;
  bookingUrl?: string;
  pnrCode?: string;
  warnings: string[];
  description: string;
}

const VTIMEZONE_BLOCKS: Record<string, string> = {
  "Europe/Amsterdam": [
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Amsterdam",
    "X-LIC-LOCATION:Europe/Amsterdam",
    "BEGIN:DAYLIGHT",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "TZNAME:CEST",
    "DTSTART:19700329T020000",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "END:DAYLIGHT",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "TZNAME:CET",
    "DTSTART:19701025T030000",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
  "Asia/Bangkok": [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Bangkok",
    "X-LIC-LOCATION:Asia/Bangkok",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0700",
    "TZOFFSETTO:+0700",
    "TZNAME:+07",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
  "Asia/Kuala_Lumpur": [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Kuala_Lumpur",
    "X-LIC-LOCATION:Asia/Kuala_Lumpur",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0800",
    "TZOFFSETTO:+0800",
    "TZNAME:+08",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
  "Asia/Singapore": [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Singapore",
    "X-LIC-LOCATION:Asia/Singapore",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0800",
    "TZOFFSETTO:+0800",
    "TZNAME:+08",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
  "Asia/Jakarta": [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Jakarta",
    "X-LIC-LOCATION:Asia/Jakarta",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0700",
    "TZOFFSETTO:+0700",
    "TZNAME:WIB",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
  "Asia/Makassar": [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Makassar",
    "X-LIC-LOCATION:Asia/Makassar",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0800",
    "TZOFFSETTO:+0800",
    "TZNAME:WITA",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n"),
};

/**
 * Escapes RFC 5545 text property values (`\`, `;`, `,`, newlines).
 */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Folds an RFC 5545 content line at 75 octets using CRLF + single space.
 */
export function foldIcsLine(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) {
    return line;
  }

  const chunks: string[] = [];
  let start = 0;
  let maxBytes = 75;

  while (start < line.length) {
    let end = start;
    let currentBytes = 0;

    while (end < line.length) {
      const char = line[end];
      if (!char) break;
      const charByteLen = Buffer.byteLength(char, "utf8");
      if (currentBytes + charByteLen > maxBytes && end > start) {
        break;
      }
      currentBytes += charByteLen;
      end += 1;
    }

    chunks.push(line.slice(start, end));
    start = end;
    maxBytes = 74; // Continuation lines start with a single leading space (1 octet).
  }

  return chunks.join("\r\n ");
}

/**
 * Adds one calendar day to a YYYY-MM-DD string (UTC-safe) for exclusive all-day DTEND.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const [yStr, mStr, dStr] = isoDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function toCompactDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

function toCompactDateTime(isoDate: string, hhmm: string): string {
  const cleanTime = hhmm.replace(/:/g, "").padEnd(4, "0").slice(0, 4);
  return `${toCompactDate(isoDate)}T${cleanTime}00`;
}

/**
 * Builds rich event description preserving booking URLs, confirmation codes, and warnings.
 */
export function buildEventDescription(event: CalendarEventItem): string {
  const parts: string[] = [];
  if (event.description) {
    parts.push(event.description);
  }
  if (event.pnrCode) {
    parts.push(`Confirmation / PNR: ${event.pnrCode}`);
  }
  if (event.bookingUrl) {
    parts.push(`Booking / Verification URL: ${event.bookingUrl}`);
  }
  if (event.warnings.length > 0) {
    parts.push(`OPERATIONAL WARNINGS:\n- ${event.warnings.join("\n- ")}`);
  }
  return parts.join("\n\n");
}

/**
 * Generates an RFC 5545 compliant `.ics` string for Google Calendar / Apple Calendar import.
 */
export function buildIcsCalendar(
  events: CalendarEventItem[],
  calendarName = "Southeast Asia 2027 Solo Command Center",
): string {
  const usedTimezones = new Set<string>();
  for (const ev of events) {
    if (!ev.isAllDay && VTIMEZONE_BLOCKS[ev.timezone]) {
      usedTimezones.add(ev.timezone);
    }
  }

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SEA2027 Solo Command Center//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ];

  for (const tz of usedTimezones) {
    const block = VTIMEZONE_BLOCKS[tz];
    if (block) {
      lines.push(block);
    }
  }

  const dtStamp = "20261205T120000Z";

  for (const ev of events) {
    const evLines: string[] = [
      "BEGIN:VEVENT",
      `UID:${ev.uid}@sea2027.local`,
      `DTSTAMP:${dtStamp}`,
    ];

    if (ev.isAllDay || !ev.startTime) {
      const dtStart = toCompactDate(ev.startDate);
      const dtEnd = toCompactDate(addDaysIso(ev.endDate, 1));
      evLines.push(`DTSTART;VALUE=DATE:${dtStart}`);
      evLines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    } else {
      const startDt = toCompactDateTime(ev.startDate, ev.startTime);
      const endTime = ev.endTime ?? ev.startTime;
      const endDt = toCompactDateTime(ev.endDate, endTime);
      evLines.push(`DTSTART;TZID=${ev.timezone}:${startDt}`);
      evLines.push(`DTEND;TZID=${ev.timezone}:${endDt}`);
    }

    evLines.push(foldIcsLine(`SUMMARY:${escapeIcsText(ev.title)}`));

    if (ev.location) {
      evLines.push(foldIcsLine(`LOCATION:${escapeIcsText(ev.location)}`));
    }

    const fullDescription = buildEventDescription(ev);
    if (fullDescription) {
      evLines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(fullDescription)}`));
    }

    if (ev.bookingUrl) {
      evLines.push(foldIcsLine(`URL:${ev.bookingUrl}`));
    }

    evLines.push(`CATEGORIES:${ev.category}`);
    evLines.push("END:VEVENT");
    lines.push(...evLines);
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
