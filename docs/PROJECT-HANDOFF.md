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
