---
name: trip-extension-workflow
description: Playbook for extending the command center: switching 77n vs 73n plans, adding stops/tasks/expenses/links/notes, logging actual local-currency spend, and migrating SQLite to PostgreSQL.
---

# Trip Extension Workflow

## 1. Switching Between 77-Night Master & 73-Night Plan B
- Update `TripPlan.isActive` via `PATCH /api/plans` (sets the chosen plan active inside a Prisma transaction).
- Itinerary, Dashboard, and Budget views read `isActive` and adjust Indonesian day counts (`33d` C1 vs `29d` e-VOA), modified stops (`73n` deltas: 1n Banyuwangi, 5n Canggu/Uluwatu, 1n Senggigi + Sat Sep 11 Wanua, 1n Labuan Bajo), and base budget comparison (`€4,933.05` vs `€4,781.26`).

## 2. Adding or Editing Entities Safely
- **UI**: Use the global `+ Quick Add` modal (`Task`, `Expense`, `Activity`, `Link`, `Note`) or inline stop/flight/transit/budget editors. All new user records set `isUserCreated: true`.
- **Code**: To add a new entity type or field:
  1. Update `prisma/schema.prisma` and run `npx prisma db push && npx prisma generate`.
  2. Add Zod schema in `src/lib/validations.ts`.
  3. Add service helper in `src/server/services/`.
  4. Expose validated Route Handler under `src/app/api/`.
  5. Wire UI drawer/form using existing `VerificationBadge` and `StatusPill` primitives.

## 3. Logging Actual Expenses in Local Currency
- `BudgetItem` accepts `actualPaidEur`, `actualLocalAmount`, `actualLocalCurrency`, and `isPaid`.
- Use `convertToEur(amount, currency)` in `src/lib/fx.ts` (ECB Dec 4, 2026 spot rates) so road expenses entered in `THB`, `MYR`, `SGD`, `IDR`, or `USD` automatically populate `actualPaidEur` while keeping the original local amount visible.

## 4. Upgrading SQLite to PostgreSQL / Supabase
1. Change `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma`.
2. Update `DATABASE_URL` in `.env` to your Postgres connection string.
3. Run `npx prisma db push && npx prisma db seed` (and `npm run verify:seed`).
