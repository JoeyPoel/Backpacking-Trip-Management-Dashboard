---
name: minimalist-dashboard-ui
description: Design system and layout specification for the calm, high-contrast, mobile-first minimalist backpacking command center inspired by Linear, Notion, and Stripe.
---

# Minimalist Dashboard UI

## Aesthetic & Color Tokens
- **Canvas & Surfaces**: `bg-zinc-50` page background, `bg-white` elevated cards with crisp `border border-zinc-200` (`rounded-xl`), subtle `hover:border-zinc-300` transitions. Zero heavy drop shadows, zero neon/glassmorphic gimmicks, zero decorative gradients.
- **Typography**: `Inter` for prose/UI labels (`text-zinc-900` headings, `text-zinc-600` body, `text-zinc-500` metadata) and `JetBrains Mono` (`tabular-nums`) for all dates, flight/train times, PNR codes, currency amounts, day margins, and percentages.
- **Disciplined Semantic Accents**:
  - **Emerald** (`emerald-700` / `emerald-50` / `emerald-200`): Booked, Done, `VERIFIED_IN_DOC`, `OFFICIAL GOV`, safe visa margin.
  - **Amber** (`amber-700` / `amber-50` / `amber-200`): `NEEDS_LIVE_CHECK`, caution/cash-only/ATM stop, `HIGH` severity monitoring.
  - **Rose** (`rose-700` / `rose-50` / `rose-200`): `CRITICAL` risk, hard closure (Friday Canopy, Monday Java temples, Clean Friday), `CONDITIONAL_WEATHER_HAZARD`, anti-scam lookalike warning.
  - **Blue** (`blue-700` / `blue-50` / `blue-200`): Flights, trains, ferries, transit connections.
  - **Slate / Zinc**: `ESTIMATE_IN_DOC`, `TODO` / neutral baseline.

## Layout & Responsiveness
1. **Desktop (`lg+`)**: Fixed `240px` left sidebar with 8 clean views + top utility bar (Active Plan switcher `77n` / `73n`, Pre-Trip vs Day-of-Trip simulator, `⌘K` search, `+ Quick Add`).
2. **Mobile (`<lg`)**: Compact sticky header + slide-out drawer and quick bottom bar so the user can check today's stop, ATM alerts, PNR codes, or log an expense one-handed while backpacking in Southeast Asia.
3. **Operational Visibility**: Never bury warnings behind extra clicks if they affect the current stop or action—display concise warning chips (`Cash Only`, `No ATMs`, `Closed Fridays`, `Dry Holy Day`, `Sneakers Mandatory`) right next to the stop, flight, or transit leg.
