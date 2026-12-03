# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev          # Next.js + Vitest concurrently (preferred)
npm run dev:full     # Next.js + Prisma Studio + Vitest concurrently

# Build & Start
npm run build        # Runs prisma generate then next build
npm start

# Testing
npm test             # Run Vitest (single run)
npm run test:watch   # Vitest in watch mode
npm run test:ui      # Vitest with browser UI
npm run test:coverage

# Linting & Formatting
npm run lint         # Prettier check + fix
npm run lint:eslint:check

# Database
npm run db:migrate   # Run Prisma migrations
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema without migration
npm run db:studio    # Open Prisma GUI
npm run db:seed-plans    # Seed the Bible in a Year plan (safe to re-run)
npm run db:import-vbt    # Import VBT (Revelation); add -- --publish to publish
npm run db:import-bsb    # Import BSB (all books except Revelation)

# Commits (enforced conventional commits)
npm run commit       # Commitizen interactive prompt
```

Run a single test file: `npx vitest run src/path/to/file.test.tsx`

## Architecture

**Next.js 16 App Router** with React 19, TypeScript, Tailwind CSS 4, Prisma 7 (PostgreSQL/Neon), NextAuth v5 beta.

### Route Groups

- `(auth)/login` — Public auth pages, no layout
- `(landing-pages)/king-of-kings` (EN) and `rei-dos-reis` (PT) — Marketing landing pages
- `(veni)/bible/**` — **Veni Bible Study**, the only app: reader (VBT + BSB), search, plans, `me` (library sync)
- `nwayouth/` — Youth ministry section

Veni is open to read without an account. Signing in (optional) syncs bookmarks, notes and plan progress. There are no protected page routes; `/api/v1/me/*` checks the session itself.
The old Bible Tracker (`/dashboard`, `/bible-tracker`) and Revelation study (`/Revelation`) were removed (git tag `archive/old-app-2026-12`); `next.config.ts` redirects them to `/bible`.

### Reading plans

Exactly two plans (slugs in `src/features/library/types.ts`):

- `bible-in-a-year` — **calendar** plan, day 1–365 from the device's date. Rows in `Plan`/`DailyReading`, seeded from `scripts/en-bible.csv` by `db:seed-plans`. Revelation is read in VBT, every other book in BSB.
- `revelation-study` — **sequential** plan, 42 sessions at the reader's pace. The commentary (provisional, from _The Fifth Gospel_) is one JSON file, `content/plans/revelation-bible-study.en.json`, validated by `src/features/plans/study-plan.ts` and read on the server by `src/server/plans/study.ts`. Not in the database.

Progress is stored per plan slug (`PlanProgress`), on the device and, when signed in, synced. Old slugs (`bible`) are mapped, and removed plans (`prophetic`, `classic`) dropped, on load.

### Authentication

NextAuth v5 beta with Credentials provider (email/password via bcryptjs) and Prisma Adapter. JWT session strategy.

- `src/auth.ts` — Main config with Credentials provider (requires DB access)
- `src/auth.config.ts` — Edge-compatible config (no middleware is mounted: nothing is gated by route)

### Database (Prisma + Neon PostgreSQL)

Key models: `User` (`selectedPlan` slug), `Plan`, `DailyReading` (365 entries), `PlanProgress`, Bible content (`BibleVersion`/`Chapter`/`Verse`), library (`Bookmark`, `Highlight`, `PersonalNote`, `ReadingHistory`). Standard NextAuth models (`Account`, `Session`, `VerificationToken`) plus `Authenticator` for WebAuthn (prepared but inactive).

Always run `db:generate` after schema changes. Migrations are in `prisma/migrations/`.

### i18n

Manual context-based implementation — no routing-level i18n library.

- Translations: `src/locales/en.json` and `src/locales/br.json`
- `LanguageContext` in `src/context/` manages language state globally
- `LanguageProvider` wraps the root layout
- User language preference persisted in `User.preferredLanguage`

### Component Structure

- `src/components/ui/` — Shadcn/Radix UI primitives
- `src/components/home/` — Landing page sections
- `src/components/veni/` — Veni Bible Study UI (`plans/` has the plan views)

### Server Actions

Mutations use Next.js Server Actions (not API routes). Action files colocated with page directories (e.g., `src/app/(auth)/login/actions.ts`).

### Testing

Vitest + React Testing Library + jsdom. Tests colocated with source files as `.test.tsx`. Setup file: `vitest.setup.ts`. Performance benchmarks in `tests/performance/`.

## Required Environment Variables

```
DATABASE_URL=          # Neon PostgreSQL connection string
AUTH_SECRET=           # Generate: openssl rand -base64 32
AUTH_RESEND_KEY=       # Resend API key
RESEND_VERIFICATION_EMAILS=
EMAIL_FROM=
AUTH_URL=              # http://localhost:3000 for dev
AUTH_TRUST_HOST=true   # For local dev
NEXT_PUBLIC_SITE_URL=  # Optional, defaults to localhost:3000
```

## Commit Convention

Commitlint enforces conventional commits. Valid types: `feat`, `fix`, `chore`, `refactor`, `test`, `docs`, `style`, `ci`, `perf`, `revert`. Use `npm run commit` for the interactive prompt.
