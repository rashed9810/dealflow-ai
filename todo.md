# Project TODO

- [x] Confirm focused MVP assumptions: boutique web design agencies as the initial niche, sample data clearly labeled, and Stripe/Resend/AI integrations kept behind configuration boundaries until credentials are supplied.
- [x] Add DealFlow domain schema and migration-ready database definitions.
- [x] Add lead fingerprinting, matching score, entitlement, and AI-output validation utilities.
- [x] Add server procedures for sample leads, preferences, saved/dismissed states, admin review, and subscription-ready billing state.
- [x] Build the public landing page with value proposition, example opportunities, pricing, FAQ, and disclaimer.
- [x] Build authenticated app navigation, dashboard, lead detail, preferences, and billing pages.
- [x] Build admin source, lead review, and scrape-run surfaces with mock scraper controls.
- [x] Add environment documentation and README setup instructions.
- [x] Add Vitest coverage for fingerprint deduplication, AI output validation, matching score, and subscription entitlement.
- [x] Run type checks, tests, and visual verification; fix any issues found.
- [x] Create the final checkpoint after all completed items are marked done.
- [x] Expand AI-output validation to cover the full required structured lead schema and fail invalid or missing fields.
- [x] Add an explicit disclaimer block to the landing page, not just a footer link to a separate page.
- [x] Add auth/route protection and subscription gating for dashboard, leads, settings, and admin routes, with locked/paywall states and dismiss functionality.
- [x] Build distinct admin sources, leads, and scrapes surfaces with usable mock scraper controls and visible scrape-run logs.
- [x] Strengthen AI lead validation to enforce ISO-date-or-null deadlines and non-empty required strings.
- [x] Implement subscription entitlement checks and locked states for unsubscribed users.
- [x] Protect admin routes with an admin-role or admin-email check.
- [x] Save a new final checkpoint after all currently completed work is finished and verified.
- [x] Wire admin source and scrape controls to meaningful mock actions or tRPC mutations.

## Verification audit

- [x] Verify every public route, CTA, navigation link, FAQ interaction, disclaimer surface, and responsive landing-page state.
- [x] Verify authentication entry, protected-route behavior, subscription entitlement behavior, and admin-role behavior.
- [x] Verify all tRPC procedures, database-backed billing lookup, schema consistency, and error paths.
- [x] Verify lead search, filtering, detail actions, saving, dismissal, preferences, billing, and admin source/scrape controls.
- [x] Add or update regression tests for any defects discovered during the audit.
- [x] Run full type checks, tests, route checks, responsive screenshots, and final quality review.
- [x] Save a fresh checkpoint after the audit is complete.
- [x] Exercise every public CTA and navigation link and confirm its expected scroll, route, or action behavior.
- [x] Add regression coverage for billing status, admin procedures, and protected error paths.
- [x] Manually verify feed search/filter, detail save/dismiss, preferences save feedback, billing feedback, and admin source/scrape controls after the audit fixes.

## Responsive quality pass

- [x] Audit public landing, pricing, FAQ, disclaimer, and sign-in layouts at mobile, tablet, and desktop widths.
- [x] Audit dashboard, lead feed, lead detail, preferences, billing, and admin layouts for overflow, clipped content, and usable navigation at all breakpoints.
- [x] Fix responsive typography, grids, sidebar/mobile navigation, form fields, buttons, tables, and horizontal overflow.
- [x] Add responsive regression coverage and capture breakpoint screenshots for every major route.
- [x] Run final type checks and tests, review remaining visual defects, and save a fresh responsive checkpoint.
- [x] Audit the standalone sign-in route at mobile, tablet, and desktop widths.
- [x] Audit the standalone disclaimer route at mobile, tablet, and desktop widths.
- [x] Save a new checkpoint after the responsive fixes and explicit route verification.
- [x] Create the responsive-quality checkpoint after all responsive fixes and explicit route screenshots are complete.

## Backend completeness pass

- [x] Audit the schema, generated migrations, database helpers, and current tRPC procedure contracts.
- [x] Persist user preferences, saved leads, dismissed leads, and admin review actions through the database.
- [x] Enforce server-side subscription entitlement and admin authorization consistently across protected procedures.
- [x] Add robust backend validation and error handling for missing users, missing records, and unavailable database states.
- [x] Add regression tests for backend persistence, authorization, entitlement, and error paths.
- [x] Run type checks and tests, verify migration state, and save a backend-complete checkpoint.
- [x] Add persistent admin review approve/reject mutations and database-backed pending-lead queries.
- [x] Enforce entitlement server-side on paid lead procedures, including lead detail access.
- [x] Replace silent database fallbacks with explicit typed errors where persistence is required, while preserving safe read-only fallbacks.
- [x] Add regression coverage for admin review persistence, entitlement rejection, and explicit database error behavior.
- [x] Save a new backend checkpoint after these fixes and final validation.
- [x] Throw typed TRPC errors from preferences.update and leadState.toggle when the database is unavailable or writes fail.
- [x] Add safe regression coverage for successful stored-lead review handling and database-unavailable write behavior.
- [x] Save the backend checkpoint after the final error-path fixes and tests pass.
