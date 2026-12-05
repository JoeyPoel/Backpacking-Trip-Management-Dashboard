import { describe, expect, it } from "vitest";
import { buildGoogleCalendarUrl } from "@/lib/google-calendar";
import type { CalendarEventItem } from "@/lib/ics";

describe("Google Calendar deep-link builder", () => {
  it("builds a pre-filled TEMPLATE URL with timezone, location, PNR, and warnings", () => {
    const ev: CalendarEventItem = {
      id: "ev-1",
      uid: "tr-wanua",
      title: "Komodo 4D3N Liveaboard",
      category: "TRANSIT",
      countryCode: "ID",
      startDate: "2027-09-14",
      endDate: "2027-09-14",
      startTime: "08:00",
      endTime: "17:00",
      isAllDay: false,
      timezone: "Asia/Makassar",
      location: "East Lombok Port",
      bookingUrl: "https://wanuaadventure.com/4days-3nights-lombok-to-flores/",
      pnrCode: "WN-998",
      warnings: ["Reconfirm Kuta pickup via WhatsApp"],
      description: "Wanua Adventure Deck Class",
    };

    const url = new URL(buildGoogleCalendarUrl(ev));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("ctz")).toBe("Asia/Makassar");
    expect(url.searchParams.get("dates")).toBe("20270914T080000/20270914T170000");
    expect(url.searchParams.get("details")).toContain("WN-998");
    expect(url.searchParams.get("details")).toContain("Reconfirm Kuta pickup via WhatsApp");
  });
});
