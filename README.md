# DealFlow AI

DealFlow AI is a full-stack lead discovery and review app for boutique web design agencies. It combines a marketing landing page, protected workspace, opportunity feed, billing flow, and admin review console.

## What is included

- React + Vite frontend with TypeScript and Tailwind styling
- Express backend with tRPC routes
- Drizzle + MySQL database layer
- Manus-style OAuth/session flow
- Stripe billing integration hooks and portal support
- database-backed approved lead feed with a development sample fallback
- admin review, source management, and scrape-run screens
- local demo auth fallback for development when OAuth is not configured

## Feature status

| Feature | Status |
| --- | --- |
| Marketing homepage and responsive workspace | Implemented |
| Protected routes and session handling | Implemented; OAuth configuration required for real login |
| Approved lead feed | Implemented with database-backed API and development fallback |
| Lead detail and saved/dismissed state | Implemented; persistence requires a database |
| User preferences | Implemented; persistence requires a database |
| Admin lead review | Implemented for stored leads |
| Admin source creation and activation toggle | Implemented; persistence requires a database |
| Admin-triggered public HTML scrape | Implemented with timeout, run logging, deduplication, and pending leads |
| PDF extraction and AI lead enrichment | Not yet implemented as a production worker |
| Stripe billing | Implemented behind Stripe configuration |
| Bangladesh payment gateway | Interface and validation implemented; provider integration required |
| Daily email digest | Not yet implemented |

## Stack

- Frontend: React, TypeScript, Vite, Tailwind
- Backend: Express, tRPC, TypeScript
- Database: MySQL via Drizzle ORM
- Auth: OAuth/session-based flow with demo fallback
- Billing: Stripe
- AI: LLM integration via backend service layer

## Prerequisites

- Node.js 18+
- npm or pnpm
- MySQL database for persistent storage (required for real DB-backed behavior)
- optional: Stripe test account keys
- optional: OAuth provider configuration
- optional: built-in Forge integration keys for AI and platform services

## Local setup

1. Install dependencies:

```bash
npm install
```

or:

```bash
pnpm install
```

2. Create a local environment file named `.env` in the project root.

3. Add the required values. At minimum, the app can start without all external services, but the database and auth providers must be configured for full functionality.

Example:

```env
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:3000
JWT_SECRET=local-development-secret-change-me

OAUTH_SERVER_URL=
VITE_OAUTH_PORTAL_URL=
VITE_APP_ID=

DATABASE_URL=

BUILT_IN_FORGE_API_URL=
BUILT_IN_FORGE_API_KEY=

STRIPE_SECRET_KEY=
STRIPE_PRICE_ID_PRO=
STRIPE_WEBHOOK_SECRET=

RESEND_API_KEY=
EMAIL_FROM=DealFlow AI <digest@example.com>

BANGLADESH_GATEWAY_URL=
BANGLADESH_GATEWAY_KEY=

```

## Run locally

Start the backend in one terminal:

```bash
npm run dev:backend
```

Start the frontend in another terminal:

```bash
npm run dev:frontend
```

Notes:

- The backend defaults to port `3000`, but if that port is in use it will automatically move to the next available port.
- The frontend defaults to Vite port `5173`; if it is busy, use a different port such as:

```bash
npm run dev:frontend -- --port 4173
```

## Useful commands

```bash
npm run check
npm test -- --run
npm run build
```

## Environment behavior

This project supports multiple deployment states. Optional integrations fail with an explicit configuration message instead of preventing the frontend or backend from starting.

### Required for full production behavior

- `DATABASE_URL` for persistent app data
- `OAUTH_SERVER_URL` and `VITE_APP_ID` for real authentication
- `STRIPE_SECRET_KEY` and `STRIPE_PRICE_ID_PRO` for billing checkout and portal flows
- `STRIPE_WEBHOOK_SECRET` for webhook verification
- `RESEND_API_KEY` and `EMAIL_FROM` for the daily digest

### Optional but supported

- `BUILT_IN_FORGE_API_URL` / `BUILT_IN_FORGE_API_KEY` for built-in storage, backend APIs, and LLM completion flows
- `VITE_OAUTH_PORTAL_URL` for corporate or external OAuth redirect flow
- `BANGLADESH_GATEWAY_URL` and `BANGLADESH_GATEWAY_KEY` for a provider implementing the documented payment session contract

### Development fallback

When `VITE_OAUTH_PORTAL_URL` is not set in development mode, the app falls back to a demo-login route instead of failing hard.

## Database notes

The app uses Drizzle with MySQL. The database layer is implemented in [server/db.ts](server/db.ts), and migrations are managed through [drizzle.config.ts](drizzle.config.ts).

Without a `DATABASE_URL`, the app starts in a development-safe fallback mode. Database mutations cannot persist, stored leads are unavailable, and the UI uses clearly marked sample data where supported. Configure MySQL before testing real persistence or deploying.

To generate and apply Drizzle migrations after setting `DATABASE_URL`:

```bash
npm run db:push
```

## Billing and auth configuration notes

Billing and OAuth are implemented in the backend, but they remain intentionally inert until the corresponding environment values are configured.

- The checkout and portal flows are blocked until Stripe is configured.
- The OAuth callback flow requires a valid provider URL and app config.
- The app still compiles and runs without them, but those features are intentionally disabled.

## Project structure

- `client/` — frontend application
- `server/` — Express + tRPC backend logic
- `drizzle/` — schema and migrations
- `shared/` — shared constants and types
- `patches/` — patched dependencies

## Quality and verification

The repo includes test coverage for core auth, lead utilities, billing configuration, and protected procedures. Run:

- `npm test -- --run` passes
- `npm run check` passes
- `npm run build` passes

The production build currently reports a non-blocking large JavaScript chunk warning. Code splitting can be added later if initial load performance becomes a priority.

## Disclaimer

DealFlow AI aggregates publicly available information and may contain omissions, delays, or errors. Users should verify the original sources, deadlines, budgets, and requirements before applying to any opportunity. The app is intended for workflow exploration and review, not as a guarantee of lead validity or availability.
