# Trainova

A full-stack SaaS fitness and nutrition coaching platform for personal coaches to manage clients, workout plans, meal plans, check-ins, subscriptions, and analytics.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/trainova run dev` — run the frontend (served at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — cookie signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, Recharts, TanStack Query, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Auth: signed session cookies (cookie-parser + SESSION_SECRET)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/trainova/` — React frontend
- `artifacts/api-server/` — Express API backend
- `lib/api-spec/` — OpenAPI specification (source of truth for API contract)
- `lib/api-client-react/` — generated hooks + Zod schemas from OpenAPI
- `lib/db/` — Drizzle ORM schema + migrations
- Theme: `artifacts/trainova/src/index.css` — electric lime primary (#84 100% 45%), sharp corners, dark/light

## Architecture decisions

- Contract-first API: OpenAPI spec in `lib/api-spec` is the source of truth; Orval generates all client hooks
- Session cookie auth: signed cookie "session" stores `{ userId }` as JSON; `credentials: "include"` on all fetches
- Monorepo path routing: frontend at `/`, API at `/api` — shared proxy routes by path prefix
- All data is coach-scoped: every resource query filters by `coachId` from the session
- Dark mode default with electric lime primary color throughout

## Product

- **Dashboard**: live KPI stats, weight progress chart, check-in bar chart, recent activity feed
- **Clients**: full CRUD with search, status badges, per-client detail page with tabs (overview, check-ins, plans, subscriptions)
- **Workout Plans**: create/delete plans with exercise builder (sets/reps/rest), template support
- **Nutrition Plans**: meal plan builder organized by meal type with macro targets
- **Check-ins**: daily client tracking (weight, mood, energy, sleep, compliance)
- **Subscriptions**: client billing records with status management and revenue summary
- **Analytics**: Recharts visualizations (weight trend, check-in bar, mood/energy line, nutrition compliance pie)
- **Settings**: profile display, light/dark/system theme switcher

## User preferences

- Electric lime brand color (#84 100% 45% light, #84 100% 59% dark)
- Sharp corners (--radius: 0rem), technical/cockpit aesthetic
- Uppercase tracking-wider label style throughout

## Gotchas

- After running codegen, `lib/api-zod/src/index.ts` must export only `./generated/api` (one line) to avoid duplicate export errors
- API server runs on port 8080 internally but is exposed at /api through the shared proxy
- The Trainova frontend workflow must be running for the preview to work
- Seeded demo account: coach@trainova.com / password123

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
