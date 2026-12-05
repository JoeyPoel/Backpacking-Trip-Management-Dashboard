import { describe, expect, it } from "vitest";
import { buildIcsCalendar, escapeIcsText, foldIcsLine, type CalendarEventItem } from "@/lib/ics";

describe("RFC 5545 .ics generator", () => {
  it("escapes commas, semicolons, backslashes, and newlines", () => {
    const escaped = escapeIcsText("Line 1; with, comma\\slash\nLine 2");
    expect(escaped).toBe("Line 1\\; with\\, comma\\\\slash\\nLine 2");
  });

  it("folds lines exceeding 75 octets with CRLF + single space", () => {
    const longLine = `SUMMARY:${"A".repeat(120)}`;
    const folded = foldIcsLine(longLine);
    const parts = folded.split("\r\n");
    expect(parts.length).toBeGreaterThan(1);
    expect(Buffer.byteLength(parts[0] ?? "", "utf8")).toBeLessThanOrEqual(75);
    expect(parts[1]?.startsWith(" ")).toBe(true);
  });

  it("emits valid VCALENDAR, VTIMEZONE, TZID, and VALUE=DATE blocks", () => {
    const events: CalendarEventItem[] = [
      {
        id: "1",
        uid: "flt-reg-cnx-urt",
        title: "Flight: CNX -> URT",
        category: "FLIGHT",
        countryCode: "TH",
        startDate: "2027-07-18",
        endDate: "2027-07-18",
        startTime: "08:10",
        endTime: "10:00",
        isAllDay: false,
        timezone: "Asia/Bangkok",
        location: "CNX -> URT",
        bookingUrl: "https://www.airasia.com/flights/from-chiang-mai-cnx-to-surat-thani-urt/",
        pnrCode: "AK1234",
        warnings: ["2.5h buffer before 12:30 Lomprayah"],
        description: "Thai AirAsia morning flight",
      },
      {
        id: "2",
        uid: "stay-ubud",
        title: "Stay: Bali Ubud (3n)",
        category: "STAY",
        countryCode: "ID",
        startDate: "2027-09-01",
        endDate: "2027-09-04",
        isAllDay: true,
        timezone: "Asia/Makassar",
        location: "Ubud, Bali",
        warnings: ["Puri Garden is CASH ONLY"],
        description: "Puri Garden Hostel",
      },
    ];

    const ics = buildIcsCalendar(events, "SEA 2027 Test");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("BEGIN:VTIMEZONE\r\nTZID:Asia/Bangkok");
    expect(ics).toContain("DTSTART;TZID=Asia/Bangkok:20270718T081000");
    expect(ics).toContain("DTEND;TZID=Asia/Bangkok:20270718T100000");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270901");
    expect(ics).toContain("DTEND;VALUE=DATE:20270905");
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("AK1234");
    expect(unfolded).toContain("CASH ONLY");
  });
});
