# DealFlow AI

DealFlow AI is a focused MVP for boutique web design agencies that turns public opportunity notices into a more usable lead pipeline. The product experience includes a marketing homepage, an AI-ranked opportunity feed, lead details, preference controls, a subscription-ready billing view, and an admin review console.

## Current MVP assumptions

The initial niche is **boutique web design agencies**. The current interface uses clearly labeled sample opportunity data so the product can be reviewed without pretending that sample records are live customer leads. Each opportunity includes a source link and the interface reminds users to verify the original source before applying.

The generated project uses the managed DealFlow full-stack template: React, TypeScript, Tailwind CSS, Express, tRPC, Drizzle, and Manus authentication. This differs from the original Next.js/Supabase proposal because the initialized project already provides secure auth, database access, typed procedures, and deployment-compatible hosting.

## Run locally

Install dependencies with `pnpm install`, then start the backend and frontend in separate terminals:

```bash
pnpm dev:backend   # http://localhost:3000
pnpm dev:frontend  # http://localhost:5173
```

The frontend uses `VITE_API_URL` for the backend URL and defaults to `http://localhost:3000`. Run `pnpm check` for TypeScript validation and `pnpm test` for the Vitest suite.

## Environment setup

The managed project already supplies its core database, session, OAuth, and built-in API variables. Before enabling production billing, email delivery, or external source ingestion, add the relevant secrets through the project’s Secrets settings. The expected integration values are shown below.

For local OAuth sign-in, the frontend and backend must receive the same application configuration:

```text
VITE_OAUTH_PORTAL_URL=<your OAuth portal URL>
VITE_APP_ID=<your registered application ID>
OAUTH_SERVER_URL=<your OAuth API URL>
VITE_API_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173/
```

Do not commit real credentials. Without the portal URL and registered app ID, sign-in safely does not start because there is no valid OAuth provider to redirect to.

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Server-side Stripe API access for Checkout and subscription state. |
| `STRIPE_WEBHOOK_SECRET` | Signature verification for Stripe webhook events. |
| `STRIPE_PRICE_ID_PRO` | Monthly DealFlow Pro price identifier. |
| `RESEND_API_KEY` | Sending the daily email digest. |
| `OPENAI_API_KEY` or built-in LLM configuration | Structured opportunity extraction and summarization. |
| `FIRECRAWL_API_KEY` | Optional public-source extraction provider. |
| `ADMIN_EMAIL` | Optional first-release admin gate. |

Secret keys must remain server-side and must never be exposed through client environment variables.

## Data and automation plan

The production pipeline should keep source adapters modular. Each adapter fetches a public page or document with bounded timeouts, records a scrape run, derives a stable fingerprint from source and canonical URL, validates structured AI output, and stores an opportunity for human approval. Authenticated sources, CAPTCHAs, paywalls, and access controls are unsupported.

The daily digest should run as a managed scheduled backend job rather than a browser process. It should select approved leads created since the user’s prior digest, apply preference matching, send only to subscribed users with notifications enabled, and record email events. The current UI exposes the intended controls and states; the actual external delivery remains configuration-gated until provider credentials are supplied.

## Quality checks

The test suite covers stable lead fingerprints, bounded AI output validation, weighted matching behavior, and subscription entitlement logic. The interface includes empty-friendly layouts, responsive navigation, locked billing-ready states, source verification links, and a compliance disclaimer.

## Deployment notes

Use the project’s built-in checkpoint and Publish workflow. Configure Stripe test mode first, register the webhook endpoint, configure the monthly price, and verify the checkout and subscription lifecycle events before switching to production credentials. Configure the digest schedule only after the email provider and source adapters have been tested manually.

## Disclaimer

DealFlow AI aggregates publicly available information and may contain omissions, delays, or errors. Users must verify the original source document, eligibility requirements, deadline, budget, and application process before taking action. DealFlow AI does not guarantee that any lead is accurate, complete, available, or suitable.
