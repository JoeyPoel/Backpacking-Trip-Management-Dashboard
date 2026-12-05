# AI Trip Planning & Multi-Tour Guide

The Trip Command Center supports **multiple saved tours** (`Trip` records in SQLite/PostgreSQL) side-by-side. You can keep the audited **Southeast Asia 2027** 77-night / 73-night expedition untouched while letting any AI plan new trips from scratch, post them directly into the dashboard, and apply non-destructive adjustments later.

---

## 4-Step Workflow: From Prompt to Saved Tour

### Step 1 — Copy the All-in-One Master Prompt
Open **`/ai-studio` → 1. Plan with AI**, enter your destination corridor, dates/duration, budget target, travel pace, and passport/currency, and click **Copy Master Prompt**.

The generated prompt instructs any LLM (Claude, ChatGPT, Gemini, or an agent with HTTP tools) to verify:
1. Seasonality & route flow
2. Visa/entry limits, official `.gov` portals (`isOfficialGov: true`), and public holiday closures
3. Flights, trains, ferries, and realistic buffer times
4. Four-pillar budget breakdown (`PRE_TRIP_FIXED`, `INTRA_ASIA_TRANSPORT`, `HEADLINE_ACTIVITIES`, `DAILY_LIVING_ATM`) + modular toggles
5. Certainty tagging (`VERIFIED_IN_DOC`, `NEEDS_LIVE_CHECK`, `CONDITIONAL_WEATHER_HAZARD`, `ESTIMATE_IN_DOC`) and executable Plan Bs

### Step 2 — Generate Strict JSON Matching `tripImportSchema`
Let the AI produce the single JSON document (or read the live machine-readable contract at `GET /api/trips/schema`, which also returns a working `sampleImportPayload` for a 10-day Japan Autumn tour).

### Step 3 — Post Directly as a Saved Tour
Either paste/upload the JSON in **`/ai-studio` → 2. Import JSON**, or let an AI agent POST directly:

**macOS / Linux (`curl`)**:
```bash
curl -X POST "http://localhost:3000/api/trips/import" \
  -H "Content-Type: application/json" \
  -d @trip.json
```

**Windows (PowerShell)**:
```powershell
Invoke-RestMethod `
  -Uri "http://localhost:3000/api/trips/import" `
  -Method Post `
  -ContentType "application/json" `
  -InFile "trip.json"
```

Every `POST /api/trips/import` request is validated by Zod (`src/lib/trip-import-schema.ts`) and executed inside an atomic Prisma transaction (`importTripPayload` in `src/server/services/trips.ts`). When `"activate": true`, the new tour becomes active immediately across `/`, `/itinerary`, `/flights`, `/calendar`, `/todos`, `/risks`, `/links`, and `/budget` without touching existing tours.

### Step 4 — Adjust Any Saved Tour Non-Destructively with AI
To change stops, add activities, update warnings, or add budget lines without overwriting hostels you already booked, PNR confirmation codes, or paid expenses:

1. Open **`/ai-studio` → 3. Adjust with AI** (or fetch `GET /api/trips/<tripId>/export`).
2. Describe your requested change and click **Copy Prompt + Exported JSON**.
3. Paste the AI's returned patch into Step B or send directly:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:3000/api/trips/<tripId>/adjust" `
  -Method Patch `
  -ContentType "application/json" `
  -InFile "patch.json"
```

---

## API Endpoint Reference

| Method & Path | Purpose |
|---|---|
| `GET /api/trips` | List all saved tours with stage/stop/day/task counts |
| `GET /api/trips/schema` | Machine-readable enum & field reference + `SAMPLE_JAPAN_DEMO_TRIP` |
| `POST /api/trips/import` | Create or upsert a complete tour (`tripImportSchema`) |
| `GET /api/trips/[id]/export` | Export any saved tour to clean AI-readable JSON |
| `PATCH /api/trips/[id]/adjust` | Apply non-destructive AI edits (`tripAdjustSchema`) |
| `PATCH /api/trips/[id]/activate` | Switch which saved tour is globally active |
| `DELETE /api/trips/[id]` | Delete a saved tour (guarded against deleting the sole remaining tour) |
| `GET /api/calendar/ics` | Download RFC 5545 `.ics` calendar for the currently active tour |

---

## Core Enum Values (`tripImportSchema`)

- `verificationStatus`: `VERIFIED_IN_DOC` · `NEEDS_LIVE_CHECK` · `CONDITIONAL_WEATHER_HAZARD` · `ESTIMATE_IN_DOC`
- `stops[].category`: `CITY_CULTURE` · `ISLAND_BEACH` · `MOUNTAIN_TREK` · `JUNGLE_NATURE` · `TRANSIT_HUB` · `LIVEABOARD_SEA`
- `days[].activities[].category`: `SIGHT` · `HIKE` · `PARTY` · `TRANSIT` · `ADMIN` · `RECOVERY` · `DIVE`
- `transitLegs[].mode`: `TRAIN` · `FERRY_CATAMARAN` · `BUS_MINIVAN` · `SHUTTLE` · `LIVEABOARD` · `RAIL_BORDER`
- `budgetItems[].pillar`: `PRE_TRIP_FIXED` · `INTRA_ASIA_TRANSPORT` · `HEADLINE_ACTIVITIES` · `DAILY_LIVING_ATM`
- `links[].category`: `FLIGHTS` · `TRAINS_BUSES` · `FERRIES_BOATS` · `VISAS_ARRIVAL_CARDS` · `PARKS_TICKETS` · `HOSTELS` · `INSURANCE_HEALTH` · `ADVISORIES_SAFETY` · `MONEY_ESIM`
- `risks[].category`: `VISA_BORDER` · `SECURITY_ADVISORY` · `VOLCANO_WILDFIRE` · `WEATHER_SEASONAL` · `HOLIDAY_CLOSURE` · `INSURANCE_LEGAL` · `MONEY_LOGISTICS` · `HEALTH`
