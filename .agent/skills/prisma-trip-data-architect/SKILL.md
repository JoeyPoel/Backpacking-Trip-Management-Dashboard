---
name: prisma-trip-data-architect
description: Architectural standards for Prisma schema design, SQLite-to-PostgreSQL portability, Zod validation, service-layer isolation, and idempotent modular seeding.
---

# Prisma Trip Data Architect

## Schema & Database Conventions
1. **Datasource Portability**: Keep `provider = "sqlite"` with `url = env("DATABASE_URL")` in `prisma/schema.prisma`, using only standard Prisma scalar types (`String`, `Int`, `Float`, `Boolean`, `DateTime`) and enums supported identically by SQLite and PostgreSQL so switching to Postgres/Supabase requires editing only `provider` and `DATABASE_URL`.
2. **User Extensibility Fields**: Every mutable domain model MUST include `isUserCreated Boolean @default(false)`, `updatedAt DateTime @updatedAt`, and `notes String?` so users can edit seeded records or add custom stops, tasks, expenses, links, and notes safely.
3. **Deterministic Slugs**: Every seeded entity MUST carry a unique `slug String @unique` (or natural unique key like `dayNumber`/`date` on `ItineraryDay`) so `npx prisma db seed` can run repeatedly via `upsert`.
4. **Never Overwrite User Edits on Reseed**: When seeding, only update authoritative reference fields on existing records if `!existing.isUserCreated`, or preserve user-entered booking fields (`bookingStatus`, `pnrCode`, `bookedHostelName`, `bookedPriceEur`, `actualPaidEur`, `isPaid`, `status`) when already modified by the user.

## Service & Validation Layer
1. **No Raw Prisma in UI Components or Route Handlers**: All database reads and writes live under `src/server/services/*` (`dashboard.ts`, `itinerary.ts`, `flights.ts`, `calendar.ts`, `todos.ts`, `risks.ts`, `links.ts`, `budget.ts`, `notes.ts`).
2. **Strict TypeScript & Zod**: `tsconfig.json` enforces `"strict": true` with zero `any`. Every API mutation parses `request.json()` through a Zod schema in `src/lib/validations.ts` and catches errors cleanly (never leaving a `catch` block empty).
3. **Modular Seeding**: Keep `prisma/seed.ts` as an orchestrator calling domain modules in `prisma/seeds/` (`plans.ts`, `stages.ts`, `stops.ts`, `days.ts`, `flights.ts`, `transit.ts`, `todos.ts`, `links.ts`, `risks.ts`, `budget.ts`, `notes.ts`).
