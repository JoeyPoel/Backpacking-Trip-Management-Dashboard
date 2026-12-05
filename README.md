# Southeast Asia 2027 Solo Trip Command Center

Feasibility-audited personal trip-management web application for solo backpacking across **Thailand (21n)**, **Malaysia (21n)**, **Singapore (3n)**, and **Indonesia (32n)** from **Monday, July 5, 2027** to **Wednesday, September 22, 2027** (77 nights on the ground / 80 days door-to-door), with a built-in **73-night Zero-Extension Plan B** (returning Fri Sep 17, 2027 on a 30-day B1 e-VOA).

Every date, flight benchmark, train/ferry timetable, hostel recommendation, visa cap, 2027 holiday/closure collision, risk, Plan B, ECB Dec 4, 2026 FX rate, and booking URL is grounded strictly in [docs/source-extraction.md](./docs/source-extraction.md).

## Tech Stack
- **Next.js (App Router)** + **TypeScript (`strict: true`)**
- **Prisma ORM** (SQLite `file:./dev.db` default; 1-line switch to PostgreSQL/Supabase in `prisma/schema.prisma`)
- **Zod** request validation + isolated domain service layer (`src/server/services/*`)
- **Tailwind CSS** + **Lucide React**
- **RFC 5545 `.ics` Calendar Export** (`src/lib/ics.ts`) + **Google Calendar Deep Links** (`src/lib/google-calendar.ts`)

## Running Locally

```bash
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

Open `http://localhost:3000`.

## Verification Commands

```bash
npm test              # Vitest unit tests (RFC 5545 .ics, Google Calendar URL, ECB FX & scenario math)
npm run verify:seed   # Deterministic DB + budget (€4,933.05) + 77n/73n night-count + .ics validation
npm run typecheck     # tsc --noEmit
npm run lint          # next lint
npm run build         # Production Next.js build
```

## Multi-Tour Support & AI Trip Studio

Switch between saved tours anytime from the sidebar dropdown or build new trips with AI in **`/ai-studio`**:
- **1-Prompt AI Planning**: Fill out your corridor, dates, budget, and pace in `/ai-studio` to copy an all-in-one Master Prompt that guides any AI through feasibility checks and outputs structured JSON.
- **Direct Tour Import**: Post AI-generated JSON straight to `POST /api/trips/import` (or paste/upload in `/ai-studio`) to save it as a complete active tour without touching existing tours (or try the 1-click **10-Day Japan Autumn** demo).
- **Non-Destructive AI Adjustments**: Export any saved tour (`GET /api/trips/[id]/export`) and apply targeted patches (`PATCH /api/trips/[id]/adjust`) without overwriting booked hostels, PNR codes, or paid expenses.

See [docs/AI-TRIP-PLANNING-GUIDE.md](./docs/AI-TRIP-PLANNING-GUIDE.md) and `GET /api/trips/schema` for the complete prompt workflow and API examples.

## Supabase + Vercel Deployment (`trip-management-dashboard`)

This repository is configured for **Supabase PostgreSQL** (`prisma/schema.prisma` using `postgresql`, `DATABASE_URL`, and `DIRECT_URL`) and public **Vercel** hosting without login gating.

1. Set environment variables in Vercel Project Settings (`joeypoels-projects/trip-management-dashboard` or `https://vercel.com/joeypoels-projects`):
   - `DATABASE_URL`: Supabase Supavisor Transaction Pooler URL (`:6543/postgres?pgbouncer=true&connection_limit=1`)
   - `DIRECT_URL`: Supabase Supavisor Session Pooler URL (`:5432/postgres`)
   - See [`.env.example`](./.env.example) for exact placeholder format.
2. Vercel runs `npm run build` (`prisma generate && next build`) automatically on every push to `main`.
3. To re-push schema or seed Supabase PostgreSQL from local CLI:
   ```bash
   npx prisma db push && npx prisma db seed && npm run verify:seed
   ```
