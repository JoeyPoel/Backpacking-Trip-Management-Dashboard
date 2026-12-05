---
name: calendar-and-gcal-export
description: Standards for RFC 5545 .ics calendar generation with accurate Southeast Asia and Amsterdam IANA timezones, and Google Calendar deep-link URL generation.
---

# Calendar & Google Calendar Export

## RFC 5545 `.ics` Generation (`src/lib/ics.ts`)
1. **Envelope & Line Rules**:
   - Begin with `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID:-//SEA2027 Solo Command Center//EN`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH`, and `X-WR-CALNAME`.
   - Use strict CRLF (`\r\n`) line endings and fold any line exceeding 75 octets using `\r\n ` (CRLF + single space).
   - Escape `\`, `;`, `,`, and newlines (`\n` → `\\n`) inside `SUMMARY`, `LOCATION`, and `DESCRIPTION`.
2. **Accurate IANA Timezones**:
   - Include standard `VTIMEZONE` blocks and `DTSTART;TZID=<iana>` / `DTEND;TZID=<iana>` for timed events across:
     - `Europe/Amsterdam` (AMS/DUS departure & NL return, pre-trip deadlines)
     - `Asia/Bangkok` (Thailand: UTC+7)
     - `Asia/Kuala_Lumpur` (Malaysia: UTC+8 — note +1h jump at Padang Besar)
     - `Asia/Singapore` (Singapore: UTC+8)
     - `Asia/Jakarta` (Java: UTC+7)
     - `Asia/Makassar` (Bali, Penida, Gili T, Lombok, Komodo/Flores: UTC+8 — note +1h WITA jump at Ketapang→Gilimanuk)
   - Use `VALUE=DATE` (`YYYYMMDD` with exclusive next-day `DTEND`) for all-day stays, holy days, closures, and deadline windows.
3. **Rich Event Context**: Every `DESCRIPTION` MUST preserve booking URLs, terminal/pier names, confirmation numbers (`pnrCode`), and operational warnings (e.g., 16:00 Jerantut ATM stop, 18:00 permit counter, Clean Friday, mandatory clinic check).
4. **Supported Export Scopes**: `full` (80-day trip + stays + transit + activities + deadlines), `deadlines` (pre-trip windows + T-72h border/park alerts), `transit` (flights + trains + ferries + shuttles), and `stage` (filtered by country code `TH`, `MY`, `SG`, `ID`).

## Google Calendar Deep-Link (`src/lib/google-calendar.ts`)
- Generate `https://calendar.google.com/calendar/render?action=TEMPLATE` URLs with `text`, `dates` (`YYYYMMDDTHHMMSS/YYYYMMDDTHHMMSS` with `ctz=<iana>` for timed events, or `YYYYMMDD/YYYYMMDD` for all-day events), `location`, and `details` (booking URL, PNR, warnings).
