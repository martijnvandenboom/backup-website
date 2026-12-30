# Authentication implementation status

**Last updated:** 2026-12-30  
**Branch:** feature/user-accounts-auth  
**Status:** Firebase Authentication implementation is deployed successfully to Cloudflare Preview. User-reported functional testing of the flows they tried is successful. Independent security review and complete acceptance coverage remain outstanding. Preview only.

## Firebase project setup

- Firebase project: `vandenboom-icu` (Spark plan).
- Registered Web app nickname: `vandenboom.icu`.
- Web app ID: `1:354105323540:web:c8c50c1fa9d29b1ca23701`.
- Email/Password and Google sign-in providers are enabled.
- Authorized domains include `vandenboom.icu` and the stable Preview alias `feature-user-accounts-auth.backup-website.pages.dev`, along with Firebase defaults.
- Cloudflare Pages Preview and Production both have `FIREBASE_PROJECT_ID=vandenboom-icu`.
- Public Web SDK configuration is in `static/firebase-config.js`; Analytics is not linked.

## Current decision

Firebase Authentication is the approved identity/password provider for vandenboom.icu.

- Firebase owns registration, login, passwords, email verification, password reset, email changes, and refresh-token lifecycle.
- Cloudflare Pages Functions verify Firebase ID tokens and authorize application API access.
- Cloudflare D1 stores the application profile, role, status, audit data, and app-specific records.
- Add a unique `firebase_uid` to map Firebase identity to the existing D1 profile.
- Use Firebase built-in account-management emails initially. Brevo is not required for the initial migration.
- Keep the first implementation on Firebase Spark/no-cost plan.

See [FIREBASE-MIGRATION-ARCHITECTURE.md](FIREBASE-MIGRATION-ARCHITECTURE.md) for the full design and acceptance criteria.

## Existing custom implementation (legacy; not the target)

Current branch files include:

- `functions/lib/auth.ts`: custom PBKDF2-HMAC-SHA-256 hashing (600,000 iterations), D1 session creation/validation, `__Host-vdb_session` cookie, origin/rate-limit helpers, and email sending.
- `functions/api/auth/me.ts` remains part of the Firebase-backed API. The old D1 password/session, email-token verification and D1/WebAuthn passkeys routes have been retired.
- Frontend pages/scripts for register, login, verification, and account.
- D1 migrations for users, sessions, verification/reset tokens, WebAuthn, audit events, and rate limits.

These are legacy components. Do not extend them as a parallel authentication authority. Retire them in controlled stages after Firebase Preview tests pass.

## Historical blocking defect

A prior Preview registration request returned HTTP 500 at stage `password-hash-pbkdf2-derive`. The observed failure occurred in the custom PBKDF2 password-hashing flow before D1 user creation or email delivery.

This issue is not a blocker for implementing Firebase Auth as the new authority, but it matters for rollback and existing-account migration. Do not spend time debugging the legacy PBKDF2 path unless required for transition. Do not weaken password hashing.

## Existing password hash migration constraint

Legacy hashes use PBKDF2-SHA-256 with 600,000 rounds, a 16-byte salt, and 256-bit output. Firebase's documented PBKDF2_SHA256 import configuration has a maximum rounds value of 120,000. The legacy hashes therefore cannot be imported directly with matching parameters.

Before migration:
- inspect Preview and Production account counts/data safely;
- do not assume there are no users based only on the previous handoff;
- never export plaintext passwords;
- if real users exist, design a controlled password reset/re-enrollment or another validated migration route;
- Preview test accounts can be recreated.

## Security design requirements

- Verify Firebase ID token signature and claims on every protected API request.
- Validate RS256, key ID, audience, issuer, expiration, issued-at, auth time, and subject.
- Require verified email where appropriate.
- Derive UID/email only from validated token claims, never from request JSON.
- Read roles and application status from D1; never trust client-supplied roles.
- Reject suspended profiles.
- Do not store or log passwords, Firebase ID tokens, refresh tokens, action codes, cookies, or API secrets.
- Keep secrets out of Git and chat.
- Use no-store/no-referrer protections on account-action pages; do not load third-party analytics/scripts there.
- Use stable authorized Preview domain(s); hashed Pages deployment hostnames change.
- Keep Production and `main` untouched until explicit approval.

## Passkeys

The current SimpleWebAuthn implementation is coupled to custom D1 sessions. Leave passkey code/tables dormant during the initial Firebase migration. Revisit as a separate phase after core Firebase flows are stable; do not assume existing endpoints work with Firebase identity.

## Implementation state

- [x] Firebase Authentication selected by user.
- [x] Migration architecture documented.
- [x] Firebase project configured: `vandenboom-icu` on Spark.
- [x] Firebase Web app registered and public client configuration recorded in `static/firebase-config.js`.
- [x] Email/Password and Google providers enabled; production and stable Preview domains authorized.
- [x] `FIREBASE_PROJECT_ID=vandenboom-icu` added to Cloudflare Pages Preview and Production.
- [x] Firebase verification and password-reset flows use Firebase action codes handled by `static/auth-action.js` at `/auth/action/`.
- [x] Firebase ID-token verifier implemented in Pages Functions (`jose`, Secure Token JWKs, project audience/issuer and time claims).
- [x] D1 `firebase_uid` migration applied to Preview only.
- [x] Profile provisioning and status/role enforcement implemented in `/api/auth/profile` and `/api/auth/me`.
- [x] Frontend registration/login/logout migrated to Firebase SDK; Google sign-in is wired.
- [x] Firebase verification email sending and password-reset email request are wired; custom Firebase action-code handling is implemented.
- [x] Removed hardcoded email-based administrator override; D1 role is the sole application role source.
- [x] Admin API checks the active Firebase UID against the D1 administrator role and protects administrator profiles from user-management actions.
- [x] Profile settings support display name, first/last name, phone, country, optional address, and optional birth date with server-side validation.
- [x] Registration now reports D1 profile provisioning failures instead of silently treating registration as complete.
- [x] Bootstrapped the first Preview administrator role for the verified, active Firebase-linked account; verified by read-only D1 query.
- [x] Latest Preview deployment completed successfully (commit `8571a73406ee3de549d89097dcc969c23c23ed30`; deployment `bba72984`).
- [x] User reports that all flows they personally tried in Preview are working.
- [x] Self-service deletion now refuses to remove the final active D1 administrator; change committed to Preview branch.
- [ ] Complete independent security review and remaining acceptance coverage (including account deletion failure recovery, admin authorization, and unauthenticated API checks).
- [x] Retired legacy D1 password/session, email-token, and WebAuthn endpoints after checking frontend references; legacy D1 tables remain for rollback/audit assessment.
- [ ] Review and remove unused legacy PBKDF2/session helper code and obsolete D1 schema only after confirming no remaining dependencies.
- [ ] Production release approved explicitly by user.

## Legacy authentication endpoint retirement (2026-12-30)

- Removed the unused D1 password/session endpoints: `/api/auth/login`, `/api/auth/logout`, and `/api/auth/register`.
- Removed the legacy D1 email-token verification endpoint and legacy D1/WebAuthn passkeys endpoint.
- Reviewed the frontend authentication, account, admin and middleware files for references. The only remaining call was in `static/verify-email.js`; it now gives a retired-link message and no longer calls the legacy endpoint.
- Firebase email verification and password reset continue through Firebase action codes handled by `static/auth-action.js` at `/auth/action/`.
- Legacy D1 tables were intentionally retained for rollback/audit assessment; no database rows or Production resources were changed.
- Preview deployment and functional regression checks are still required after these commits. Do not mark Production readiness until those checks pass.


## Account deletion recovery limitation

The current deletion flow removes the D1 application profile first and then calls Firebase `deleteUser` in the browser. If Firebase deletion fails after the D1 cleanup succeeds (for example, an unexpected network/service failure), the Firebase identity can remain while its D1 profile and profile fields have already been deleted. The UI reports this as a cleanup failure, but there is not yet a transactional recovery path. Do not treat account deletion as fully production-ready until a two-phase deletion design is implemented and tested. A safer design is: authenticated, recent-login prepare step creates a short-lived one-time deletion intent; client deletes the Firebase identity; then a one-time finalize request removes D1 data. If Firebase deletion fails, the intent expires and the D1 profile remains intact. This requires a Preview-only D1 migration and end-to-end testing.

## Latest Preview validation

- Latest security-cleanup commit `85036293427b410898d7fc269bc5756d02541c77` deployed successfully to `https://3bd55133.backup-website.pages.dev` (Preview).
- Unauthenticated API smoke tests could not be completed through the available browser access path; run them against the Preview deployment with direct HTTP tooling before Production review.

## Two-phase account deletion implementation (2026-12-30)

- Added `POST /api/auth/account/prepare-delete`: requires a valid Firebase ID token, recent authentication (within five minutes), verified email, active D1 profile, and the final-active-administrator safeguard.
- The prepare endpoint creates a cryptographically random 256-bit intent token, stores only its SHA-256 hash, and expires it after ten minutes.
- Added `POST /api/auth/account/finalize-delete`: requires same-origin JSON and the one-time intent token. It atomically consumes the intent and deletes the user's D1 records in a D1 batch.
- Consumed intent rows remain until expiry so a repeated finalize request can return idempotent success after a lost response. Expired intents are pruned on the next prepare request.
- Updated the browser deletion flow to prepare first, delete the Firebase identity second, and finalize D1 cleanup last. The intent token is kept in sessionStorage only to retry finalization in the same browser session.
- Retired the previous `DELETE /api/auth/account` endpoint with HTTP 410 so clients cannot invoke the unsafe profile-first deletion flow.
- Added English and Dutch status text for a pending finalization.
- Added migration `0005_account_deletion_intents.sql`. **Not yet applied to any D1 database.** Preview schema application requires explicit approval; Production is untouched.
- Remaining limitation: if Firebase deletion succeeds and the browser session is lost before finalization reaches D1, the intent remains until expiry and D1 profile data may remain orphaned. The current design supports same-session retry, not guaranteed server-side recovery after browser loss. A scheduled or operator recovery mechanism is a separate follow-up.
- End-to-end tests, migration application, and Preview deployment validation are still pending. Do not mark account deletion or Production readiness complete.


## Password-reset diagnostics update (2026-12-30)

- Updated `static/forgot-password.js` to distinguish Firebase errors for unauthorized domains, disabled Email/Password provider, rate limiting, network failures, and invalid email input.
- The browser console now records only the Firebase error code and error name for diagnosis. It does not log the submitted email, password, ID tokens, or other credentials.
- Added matching English and Dutch user-facing messages in `static/i18n.js`. Unknown errors retain a generic message to avoid exposing account-existence information.
- Changes are on `feature/user-accounts-auth`; Preview deployment and browser verification are pending. Production and `main` were not changed.


## Laptop handoff — current verified state (2026-12-30)

This section supersedes earlier statements in this file that migration 0005 was pending or that the latest Preview deployment was not yet validated.

- Working branch: `feature/user-accounts-auth`. Latest committed change at handoff: `e10f71d6b7ee98c51fd6e0b993a479e4a3aae5dd` (`Document password reset diagnostics`). Do not work on `main` or Production without explicit approval.
- Cloudflare Pages Preview deployment for that commit: `https://5af259f6.backup-website.pages.dev`; build and deploy stages were confirmed successful. Stable feature alias: `https://feature-user-accounts-auth.backup-website.pages.dev`.
- Preview D1 migration `0005_account_deletion_intents.sql` **was applied successfully** to `vandenboom-icu-preview` on 2026-12-30. Read-only verification confirmed table `account_deletion_intents` and index `idx_account_deletion_intents_expiry`. No user rows were changed by the DDL. Production D1 was not touched.
- Password-reset page now maps common Firebase error codes to safe English/Dutch messages and logs only error code/name (never email, password, tokens or credentials). Latest Preview deployment includes these changes.
- User tested the reset form on Preview. The page displayed the generic success message, but the reset email did not arrive. Remember: Firebase accepting `sendPasswordResetEmail` does not prove delivery, and anti-enumeration behavior can return success even when no matching Firebase Auth user exists.
- Read-only Preview D1 lookup found one profile matching the user's test address; it is Firebase-UID-linked but has `status='pending'` and no `email_verified_at`. This is application-profile state only; it does **not** prove whether the Firebase Auth user exists or whether Firebase sent an email. Do not alter the profile status to work around email delivery.
- The next diagnostic step is to use the configured Firebase ChatGPT integration from the user's laptop/desktop session (the user reports the Firebase integration is desktop-only and is unavailable while working on iPad). Inspect Firebase Authentication user existence/disabled state, Email/Password provider, authorized domains, password-reset email template/action URL, and available delivery/logging evidence. Do not claim these checks have been done yet.
- Do not ask the user to repeat the Preview reset test before inspecting Firebase. Do not expose or request secrets. No Production or `main` changes have been made.
- Remaining acceptance work: verify actual password-reset delivery and action-code completion; verify email verification delivery; run non-destructive API auth tests; test two-phase account deletion and its known browser-session-loss limitation; finish security review. No Production release approval has been given.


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


## Final-administrator deletion safeguard hardening (2026-12-30)

- Rechecked the active-admin invariant inside `finalize-delete`, not only in `prepare-delete`. This closes the time-of-check/time-of-use gap where another administrator could be removed or suspended after an intent was issued.
- The D1 batch consumes the deletion intent only if the target is not an active administrator or another active administrator still exists. All dependent cleanup statements require that exact intent-consumption timestamp, so a rejected final-admin deletion does not remove profile data.
- The endpoint returns HTTP 409 when finalization is blocked because the target is the last active administrator.
- Commit: `cf5df7b480a993d5fcf2d83dce091f85c1992ae9`.
- This is a code-level hardening change only. Preview deployment and non-destructive regression tests are still required; no account deletion was performed as a test.
- Administrator-initiated deletion is retryable without a new migration: the Firebase Admin helper treats Firebase `USER_NOT_FOUND` as an idempotent success, and the D1 cleanup batch can be retried while the profile row remains. The admin page now displays the server error instead of hiding it, and the API explicitly tells the administrator to retry Delete for that same user if Firebase deletion succeeded but D1 cleanup failed. No status is changed and no new schema is required. This recovery path still needs controlled failure-injection testing; do not test by deleting a real account.


## Administrator deletion retry handling (2026-12-30)

- Reviewed the administrator DELETE endpoint, Firebase Admin helper, and administrator UI.
- Confirmed the Firebase Admin helper treats `USER_NOT_FOUND` as an idempotent success. If Firebase deletion succeeds but the D1 batch fails, the user profile row remains (the D1 batch is transactional); retrying the same admin Delete request can therefore complete the D1 cleanup without requiring another Firebase user deletion.
- Updated the API response to explicitly instruct the administrator to retry the same deletion when D1 cleanup fails after Firebase deletion.
- Updated the admin UI to show the server-provided error instead of replacing it with a generic message, including the retry instruction.
- No D1 migration, user status change, account deletion, or Production change was performed.
- Still required: controlled failure-injection test of the retry path and review of audit-event behavior. Do not use a real account deletion as a test.


## Exclusive administrator self-deletion reservation (2026-12-30)

- Added migration `0006_admin_deletion_reservation.sql`, adding `admin_lock` to deletion intents and a partial unique index that permits at most one unconsumed administrator self-deletion intent at a time.
- Updated `prepare-delete` to mark administrator intents and return HTTP 409 when another administrator deletion reservation already exists. Non-administrator deletion intents do not take the global administrator reservation.
- Updated `finalize-delete` to require the administrator reservation marker as well as the existing active-administrator invariant.
- Applied the migration to the Preview D1 database only. Read-only schema inspection before migration showed no unconsumed deletion intents. The DDL completed successfully; Production D1 was not touched.
- Local SQLite constraint simulation confirmed that a second pending administrator reservation is rejected and a new reservation is allowed after the first is consumed. This is a focused database-constraint test, not a full Cloudflare D1/Pages integration test.
- Commits: migration `b456446a13a78821e2703a40a14e7f4d39cd20e3`; preparation serialization `d29fee6be06c7efe00a63d80aa0128b30740bf06`; error classification `ecb9b924727012454334508e8b4a88edfb39d7ad`; finalization reservation check `f5fccf4e63e66809c9101d9267831f93a7d7ac3f`.
- Reservation lifetime is bounded by the existing 10-minute intent expiry. Expired intents are removed when a new deletion is prepared. A failed/incomplete admin deletion may therefore block another admin self-deletion until expiry; it does not block ordinary user deletion.
- No account was deleted, no user status was changed, and no Production or `main` change was made.


## Deletion-intent recovery and regression test automation (2026-12-30)

- Replaced the browser-readable deletion-intent value and tab-scoped sessionStorage dependency with a short-lived `__Host-vdb_delete_intent` cookie (`HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=600`). The browser no longer receives or stores the bearer intent in JavaScript.
- The finalization endpoint reads the cookie, remains same-origin-only, and clears the cookie after successful/idempotent finalization or expiry. With no pending cookie it returns an idempotent no-op, allowing ordinary sign-out to continue normally.
- Added authenticated `POST /api/auth/account/cancel-delete` so a still-authenticated user can cancel an unconsumed intent if Firebase account deletion fails. The cancellation checks that the intent belongs to the Firebase UID before deleting it and clearing the cookie.
- The client now attempts cancellation after a failed Firebase delete, and relies on the HttpOnly cookie for recovery after a tab/browser restart while the 10-minute intent remains valid.
- Added Node built-in regression tests for the D1 administrator reservation constraint and a GitHub Actions workflow on `feature/user-accounts-auth`. Four tests passed locally under Node 22: exclusive admin reservation, ordinary user reservation independence, reservation release after consumption, and the 0/1 constraint.
- GitHub Actions run 6 was queued for commit `571d6b2fda8f26d1268ed8fc562a0fea9b404d27` at the time of this update. Preview deployment of that commit was also queued; deployment completion and browser-level cookie behavior remain to be verified.
- No account deletion was performed. No Production or `main` changes were made.
