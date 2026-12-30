# vandenboom.icu — project handoff

**Last updated:** 2026-12-30  
**Repository:** martijnvandenboom/backup-website  
**Working branch:** feature/user-accounts-auth  
**Production branch:** main  
**Status:** Firebase Authentication implementation is deployed successfully to Preview. User reports the flows they tried are working. Independent security review and remaining acceptance coverage are still required. Preview-only.  
**Architecture source of truth:** [FIREBASE-MIGRATION-ARCHITECTURE.md](FIREBASE-MIGRATION-ARCHITECTURE.md)

## Objective

Build secure user registration, login, email verification, password reset, and account/profile functionality for vandenboom.icu. The site uses Hugo on Cloudflare Pages, Pages Functions for backend APIs, and Cloudflare D1 for application data.

The user explicitly selected **Firebase Authentication** as the identity/password provider. Firebase becomes the sole authority for registration, login, passwords, email verification, password reset, and email changes. Cloudflare D1 remains the application profile/roles/status store. Do not continue the earlier Brevo-first or custom PBKDF2 implementation plan.

## Environment

- Website: https://vandenboom.icu
- GitHub repository: martijnvandenboom/backup-website
- Cloudflare Pages project: backup-website
- Cloudflare Pages project ID: b37e60f7-3838-4c71-8c01-4f66b8b96e35
- Cloudflare account ID: d85f8728d48d2b58d1e4df83d905577d
- Pages project hostname: backup-website.pages.dev
- Production branch: main
- Working branch: feature/user-accounts-auth
- Hugo build command: `hugo --gc --minify --enableGitInfo -b $CF_PAGES_URL`
- Build output: `public`
- Hugo version: 0.164.0
- Compatibility date: 2026-07-20
- Preview D1: `vandenboom-icu-preview`, UUID `a5b44d6f-b585-45d1-8ae3-04b9e7f8a543`
- Production D1: `vandenboom-icu`, UUID `1bbd85a3-e994-4e9f-bfec-05d34a9743ce`

Latest verified Preview deployment: `https://feature-user-accounts-auth.backup-website.pages.dev` (deployment `bba72984`, commit `8571a73406ee3de549d89097dcc969c23c23ed30`); build and deploy stages succeeded. The last known Production state had no auth migrations applied; verify before relying on this.

## Current repository state

The branch contains a custom auth implementation (PBKDF2, D1 sessions/cookies, custom email tokens, SimpleWebAuthn endpoints) and related Hugo pages. A prior Preview registration test failed at `password-hash-pbkdf2-derive`. That defect belongs to the old custom password flow and is no longer the target architecture. Do not spend time trying to fix the PBKDF2 path unless needed for a safe transition/rollback.

Existing PBKDF2 hashes use PBKDF2-SHA-256, 600,000 rounds, 16-byte salt, and 256-bit output. Firebase's documented PBKDF2_SHA256 import configuration supports at most 120,000 rounds, so the existing hashes cannot be imported directly with matching parameters. Verify whether any real accounts exist before migration. Never export plaintext passwords or weaken the hash. For real accounts, plan a controlled reset/re-enrollment or another validated migration strategy.

Existing custom passkey endpoints are coupled to the old D1 session model. Keep passkeys dormant during the initial Firebase migration and design their integration separately.

## Target architecture summary

- Browser: Firebase Web SDK for registration/login/logout/email actions; ID token sent as Bearer token.
- Pages Functions: verify Firebase ID token signature/claims (e.g. maintained `jose` library); derive UID/email from verified claims; enforce verified email and D1 status/role.
- D1: add unique `firebase_uid`; retain internal profile ID, profile fields, application status, role, audit data.
- Firebase: password, identity, email verification/reset, refresh tokens.
- Start with Firebase Spark; no Brevo required for initial built-in emails.
- No service-account private key should be committed or stored in Pages for ordinary public-key ID-token verification.

Read the architecture document for exact claims, flows, schema approach, security requirements, phases, and acceptance criteria.

## Non-negotiable working rules

1. Make changes only on `feature/user-accounts-auth`.
2. Do not merge, deploy, or change `main` or Production without explicit user approval.
3. Test on Preview first.
4. Keep initial spend at zero; use free tiers unless the user approves otherwise.
5. Never request API keys, passwords, tokens, service-account JSON, or private keys in chat.
6. Never log passwords, tokens, authorization headers, cookies, action codes, or sensitive request bodies.
7. Before editing a file, fetch its latest contents and SHA from the working branch. Preserve concurrent changes.
8. User is often working from an iPad; prefer connected GitHub/Cloudflare integrations and dashboard steps over terminal commands.
9. Do not claim production readiness until security and end-to-end acceptance checks pass.

## Current state and next action

Firebase project `vandenboom-icu` is already configured on Spark, the Web SDK is integrated, Email/Password and Google providers are enabled, and Firebase token verification plus D1 profile mapping are implemented. The stable Preview alias is configured. On 2026-12-30, the D1 role was made the sole source of application roles and registration was changed to report profile-provisioning failures. These commits triggered a Preview deployment. Profile settings now include the requested optional address and birth-date fields. Admin APIs authorize from the D1 role mapped to the verified Firebase UID, not from a hardcoded email. The Preview database has a designated verified, active Firebase-linked administrator profile. The guarded Preview-only role promotion succeeded and was verified with a read-only query. Next: complete the independent security review and remaining acceptance coverage (especially account deletion failure recovery, admin authorization, and unauthenticated API behavior). User-reported functional testing of the flows they tried has passed. A guard was added so self-service account deletion cannot remove the final active administrator. Legacy D1 password/session, email-token, and D1/WebAuthn API routes have now been retired on the feature branch; legacy tables remain during rollback/audit assessment. Keep all testing on Preview. Do not change Production D1, Production auth settings, or main.

## Session start checklist

See [NEXT-SESSION-CHECKLIST.md](NEXT-SESSION-CHECKLIST.md).

## Latest security review update — 2026-12-30

Retired the unused legacy D1 authentication routes on `feature/user-accounts-auth`: password login, logout, registration, D1 email-token verification and legacy D1/WebAuthn passkeys. Reviewed the relevant frontend/account/admin/middleware files; updated the remaining legacy verification-page script so it no longer calls the removed endpoint. Firebase email verification and password reset remain handled by Firebase action codes in `static/auth-action.js`. Legacy D1 tables were retained; no data or Production resources were changed. Preview deployment and regression validation remain outstanding.


Account deletion now has a two-phase implementation on this branch: recent-authenticated prepare creates a 10-minute single-use intent; the browser deletes the Firebase identity; then finalize removes D1 data. The old unsafe endpoint is retired. Migration `0005_account_deletion_intents.sql` is committed but NOT applied. The flow has not yet been deployed or end-to-end tested. Same-session retries are supported; losing the browser session after Firebase deletion but before D1 finalization can still leave orphaned D1 data. Obtain explicit approval before applying the migration to Preview only; Production and `main` remain untouched.

## Account deletion implementation update — 2026-12-30

The two-phase account deletion code and migration are committed on `feature/user-accounts-auth`:

- `migrations/0005_account_deletion_intents.sql` creates the intent table and expiry index.
- `POST /api/auth/account/prepare-delete` verifies Firebase identity, recent authentication, verified email, active profile and final-admin protection; stores only a hash of a random 256-bit token with a ten-minute expiry.
- `POST /api/auth/account/finalize-delete` consumes the intent and removes the D1 profile and related records in a D1 batch.
- Browser flow stores the intent in sessionStorage for same-session retries after Firebase deletion.
- Old `DELETE /api/auth/account` route now returns 410.
- Migration is not applied. Preview deployment and end-to-end tests are pending.
- Recovery is not guaranteed if the browser session is lost after Firebase identity deletion but before D1 finalization. Treat that as a known residual limitation, not as solved.


## Password-reset diagnostics update — 2026-12-30

Password-reset handling now maps common Firebase failures to specific safe messages (unauthorized domain, disabled Email/Password provider, too many requests, network failure, invalid email). Unknown errors remain generic. Console diagnostics contain only the Firebase error code and error name; the submitted email and credentials are never logged. This change is committed to `feature/user-accounts-auth`; wait for and verify its Preview deployment before testing. No Production or `main` changes.


## Laptop handoff — read this first (2026-12-30)

This section supersedes older status notes above where they say migration 0005 is unapplied or Preview validation is still pending.

### Repository and deployment
- Repository: `martijnvandenboom/backup-website`
- Continue only on `feature/user-accounts-auth`.
- Latest branch commit at handoff: `e10f71d6b7ee98c51fd6e0b993a479e4a3aae5dd`.
- Latest Preview deployment: `https://5af259f6.backup-website.pages.dev` (build and deploy succeeded).
- Stable Preview alias: `https://feature-user-accounts-auth.backup-website.pages.dev`.
- Production branch `main` and Production deployment/resources remain untouched.

### Database and account deletion
- Migration `0005_account_deletion_intents.sql` has been applied to Preview D1 `vandenboom-icu-preview`; table and expiry index were verified with read-only query.
- Production D1 has not been migrated or modified.
- Two-phase deletion code is deployed to Preview. It prepares a short-lived hashed one-time intent, deletes Firebase identity, then finalizes D1 cleanup. Same-browser-session retries are supported. Loss of browser session after Firebase deletion but before finalization can still leave orphaned D1 data; this is a documented residual limitation.
- Do not perform a real account deletion as a test.

### Password-reset email investigation
- The user tested the Preview reset form. It displayed the success confirmation, but no email arrived.
- The reset page uses Firebase SDK `sendPasswordResetEmail`. A resolved SDK call is not proof of delivery; Firebase may also return success to avoid revealing whether an email address has an account.
- Error diagnostics were added in `static/forgot-password.js`; common Firebase error codes now map to localized safe messages. Console output contains only Firebase error code and error name.
- Preview D1 contains a matching profile with a Firebase UID, but its application status is `pending` and `email_verified_at` is null. This does not establish whether the Firebase Auth identity exists or whether email delivery succeeded.
- On the user's laptop/desktop, use the configured Firebase ChatGPT integration (the user reports it is desktop-only and unavailable on iPad). Inspect Firebase Auth user existence and disabled state, Email/Password provider, authorized domains, password-reset email template/action URL, and any available delivery/logging evidence.
- Do not change D1 status to active or verified as a workaround. Do not ask the user to redo checks already performed. Do not request or reveal secrets.

### Next actions on laptop
1. Confirm the Firebase plugin is available in the desktop ChatGPT session and inspect the Firebase project `vandenboom-icu`.
2. Determine why password-reset and possibly verification emails are not arriving; distinguish Firebase user existence, provider/domain configuration, and delivery.
3. Test password-reset action-code completion on Preview after email delivery is fixed.
4. Continue remaining non-destructive API/authentication tests and security review.
5. Keep all work on `feature/user-accounts-auth`; no Production deployment, D1 changes, or `main` changes without explicit approval.


## Email lifecycle diagnostics (2026-12-30)

- Added structured client-side diagnostics for Firebase email verification and password-reset flows.
- Events are written to the existing Preview/Production-bound D1 `audit_events` table using `event_type='email.lifecycle'`; this implementation does not require a schema migration.
- Events include a correlation ID, purpose, lifecycle stage, outcome, Firebase error code (when present), elapsed milliseconds, client timestamp, server timestamp, Preview/Production hostname, and source marker.
- Events deliberately exclude email addresses, passwords, Firebase ID tokens, refresh tokens, action codes, cookies, authorization headers, and request bodies.
- Browser console also emits `[email-diagnostic]` structured entries for live troubleshooting.
- New same-origin endpoint: `POST /api/diagnostics/email`; it validates a strict event allow-list and applies an IP-based rate limit.
- New admin-only reader: `GET /api/admin/email-events?limit=50`; requires a verified active D1 administrator.
- Instrumented events include request started, Firebase SDK resolved/rejected, verification/reset action opened, action-code applied/rejected, reset code validated/rejected, and password reset completed/failed.
- **Interpretation:** `firebase_sdk_resolved` means the Firebase Web SDK call resolved/was accepted by the Firebase Auth API. It does NOT prove that an email was queued by the downstream mail system, delivered, accepted by the recipient server, or placed in the inbox. Firebase's client SDK does not expose a delivery receipt. Delivery needs independent Firebase/provider-side evidence or a recipient mailbox check.
- Password-reset responses intentionally retain anti-enumeration behavior; a successful SDK call may not establish that the address belongs to a Firebase user.
- Preview deployment and live event validation are required. No Production or `main` changes are authorized.
