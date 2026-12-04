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
npm run db:set-tier -- --email x@y.z --tier premium --until 2027-12-31 --source gift   # grant Premium by hand
npm run db:export-contacts -- --confirm > contacts.csv   # consented contacts only (4 columns)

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

**Veni requires a free account.** `src/proxy.ts` (Next 16 proxy, edge-safe `auth`) protects `/bible/**` (redirect to `/login?mode=register&callbackUrl=…`) and `/api/v1/me/**` (401 JSON). Which paths are protected lives in `src/lib/route-access.ts` (pure, tested). Public: `/`, `/venibible/**`, `/privacy`, `/terms`, `/about`, `/contact`, `/login`, password pages, sitemap. The device-first library still works: data saved before sign-up merges into the new account. See `docs/VENI-ACCOUNTS.md`.
The old Bible Tracker (`/dashboard`, `/bible-tracker`) and Revelation study (`/Revelation`) were removed (git tag `archive/old-app-2026-12`); `next.config.ts` redirects them to `/bible`.

### Member profile and Premium

- Profile page `/bible/me/profile` (all fields optional except name). Pure options and Zod schema in `src/features/profile/`; DB access in `src/server/profile/service.ts`; server actions in `src/app/(veni)/bible/me/profile/actions.ts`. **Faith background is sensitive data**: never log it, never export it with contacts, select only needed columns, always use the session's user id. `CONSENT_VERSION` (`src/features/profile/options.ts`) must be bumped when the privacy text changes.
- Export (`/api/v1/me/export`) and account deletion (all relations to `User` cascade; a test enforces it).
- **Access model** in `src/features/access/` (pure): `FEATURE_TIER`, `launchAccessActive`, `canAccess`, `accessState`. The Revelation commentary is Premium but free during launch: env `PREMIUM_FREE_UNTIL` (unset = off, `forever`, or an ISO date). Enforcement is server-side only: `getStudySessionContent(n, access)` in `src/server/plans/study.ts` returns blocks/notes only when unlocked (locked = header + first-paragraph teaser). The visible word is `premiumLabel` in `src/components/veni/strings.ts`. No payments yet.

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
PREMIUM_FREE_UNTIL=    # Optional: "forever" or an ISO date (2027-06-30). Unset = Premium features locked for free members
AUTH_URL=              # http://localhost:3000 for dev
AUTH_TRUST_HOST=true   # For local dev
NEXT_PUBLIC_SITE_URL=  # Optional, defaults to localhost:3000
```

## Commit Convention

Commitlint enforces conventional commits. Valid types: `feat`, `fix`, `chore`, `refactor`, `test`, `docs`, `style`, `ci`, `perf`, `revert`. Use `npm run commit` for the interactive prompt.
