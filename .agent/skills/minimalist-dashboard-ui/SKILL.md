---
name: minimalist-dashboard-ui
description: Design system and layout specification for the warm editorial, high-contrast, mobile-first backpacking command center inspired by Linear, Stripe, and editorial travel field journals.
---

# Minimalist Editorial Dashboard UI

## Aesthetic & Color Tokens
- **Canvas & Surfaces**: Warm field-journal canvas `bg-[#F7F6F2]`, `bg-white` elevated cards (`rounded-2xl border border-stone-200/90 shadow-[0_1px_2px_rgba(28,25,23,0.04)]`). Zero neon/glassmorphic clutter on data cards.
- **Dark Espresso Sidebar**: `bg-stone-950 text-stone-200` desktop sidebar with a compact destination hero card and crisp white active navigation pill (`bg-white text-stone-950`).
- **Typography**:
  - `Fraunces` (`font-serif`): Editorial page headers, country stage titles, and hero headlines.
  - `Plus Jakarta Sans` (`font-sans`): Body copy, descriptions, and controls (`text-stone-900`, `text-stone-600`, `text-stone-500`).
  - `JetBrains Mono` (`font-mono tabular-nums`): Dates, flight/train times, PNR codes, currency amounts, and visa margins.
- **Country Identity Palette (`COUNTRY_THEMES` in `src/lib/destination-media.ts`)**:
  - **Thailand (`TH`)**: Saffron Amber (`amber-500` / `amber-50`)
  - **Malaysia (`MY`)**: Rainforest Emerald (`emerald-600` / `emerald-50`)
  - **Singapore (`SG`)**: Orchid Indigo (`indigo-600` / `indigo-50`)
  - **Indonesia (`ID`)**: Volcanic Terracotta (`orange-600` / `orange-50`)
- **Semantic Accents**:
  - **Emerald**: Booked, Done, `VERIFIED_IN_DOC`, `OFFICIAL GOV`, safe visa margin.
  - **Amber**: `NEEDS_LIVE_CHECK`, caution/cash-only/ATM stop, `HIGH` severity monitoring.
  - **Rose**: `CRITICAL` risk, hard closure (Friday Canopy, Monday Java temples, Clean Friday), `CONDITIONAL_WEATHER_HAZARD`, anti-scam lookalike warning.
  - **Sky / Blue**: Flights, trains, ferries, transit connections.

## Visual Media & Storytelling Rules
1. **Local Destination Photography (`public/images/destinations/*.png`)**: All 10 destination assets live locally under `public/images/destinations/` and are mapped via `getStopMedia(stopSlug, countryCode)` in `src/lib/destination-media.ts`. Never reference external stock URLs.
2. **Journey Continuity**: Use `JourneyTimelineRibbon` on Command Center & Master Itinerary, and group stops into Country Stage chapters with connected vertical rails and transit connector pills so users immediately grasp the 80-day progression.
3. **Human-Readable Dates**: Format dates with `formatHumanDate` / `formatHumanRange` (`"Jul 6 – Jul 9"`) while keeping ISO strings in the database.
4. **Operational Visibility**: Always surface ground warnings (`Cash Only`, `No ATMs`, `Closed Fridays`, `Sneakers Mandatory`) cleanly at the point of action.
