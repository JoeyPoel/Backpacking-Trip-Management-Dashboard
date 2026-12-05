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

## Switching SQLite → PostgreSQL / Supabase
1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Update `DATABASE_URL` in `.env`.
3. Run `npx prisma db push && npx prisma db seed && npm run verify:seed`.
