# Firebase Authentication migration architecture

**Last updated:** 2026-12-25  
**Website:** https://vandenboom.icu  
**Repository:** martijnvandenboom/backup-website  
**Working branch:** feature/user-accounts-auth  
**Status:** Firebase Auth integration is implemented on this branch and the latest Cloudflare Preview build succeeded. End-to-end authentication and security checks remain. Preview only.

## Decision

Use **Firebase Authentication** as the sole authority for user identity, passwords, registration, login, email verification, password reset, and email changes.

Keep Cloudflare Pages + Hugo + Pages Functions as the website and application backend. Keep Cloudflare D1 for application profiles, roles, account status, audit data, and future application-specific data. Do not build a second password/session system in D1.

The user explicitly selected Firebase Authentication. Brevo is not the next step and is not required for the initial migration; use Firebase's built-in account-management emails first. Custom SMTP (including Brevo) can be considered later if necessary.

## Target architecture

```text
Browser
  |-- Hugo pages + Firebase Web SDK
  |      |-- create account / sign in / sign out
  |      |-- email verification / password reset
  |      |-- Firebase ID token
  |
  | Authorization: Bearer <Firebase ID token>
  v
Cloudflare Pages Functions
  |-- Verify Firebase ID token signature and claims
  |-- Enforce email_verified where required
  |-- Look up application profile by firebase_uid
  |-- Enforce D1 account status and role
  v
Cloudflare D1
  |-- users/profile + firebase_uid
  |-- roles and application status
  |-- audit events and application data

Firebase Authentication
  |-- identity, password, email actions, refresh tokens
  |-- built-in verification and reset email delivery
```

## Responsibilities

### Firebase Authentication

- Email/password registration and login.
- Password storage and password verification.
- Email verification and password reset.
- Email changes and account lifecycle.
- Client SDK refresh-token handling and sign-out.
- Firebase user UID is the external identity key.

Enable Email/Password sign-in. Start on the Spark (no-cost) plan. Keep Analytics disabled unless explicitly needed. Configure only the required authorized domains.

### Cloudflare Pages Functions

For protected API requests, the browser sends:

```http
Authorization: Bearer <Firebase ID token>
```

The backend must validate the ID token before trusting any identity claim. Use a maintained JWT library such as `jose` and Google's Firebase Secure Token public signing keys. Validate at least:

- RS256 signature and matching `kid`;
- `aud` equals the configured Firebase project ID;
- `iss` equals `https://securetoken.google.com/<projectId>`;
- `exp`, `iat`, and `auth_time` are valid;
- non-empty `sub` (Firebase UID);
- `email_verified === true` for endpoints requiring verified email.

Set `FIREBASE_PROJECT_ID` as a non-secret Pages environment variable. Do not put service-account JSON/private keys in the repository or Pages. Normal ID-token verification uses Google's public keys and does not require a service-account private key.

Never accept a UID, email, role, or verification state from the request body as authoritative. Derive identity from the verified token. Load role and application status from D1. Reject suspended/disabled application profiles even if a previously issued ID token remains cryptographically valid.

### Cloudflare D1

Add a unique `firebase_uid` column to the existing `users` table. Keep the existing internal `id` as the stable application profile primary key. Keep profile fields, application role, account status, timestamps, and audit records.

Suggested mapping:

- `users.id`: existing internal profile ID;
- `users.firebase_uid`: unique Firebase UID;
- `users.email`: synchronized verified email;
- `users.status`: application state (pending/active/suspended);
- `users.role`: server-controlled application role.

Do not let clients assign or change roles. Define a safe first-login/profile-provisioning path. A Firebase account should not gain application access until the D1 profile is created and its status is active.

## Frontend flows

### Registration

1. Use Firebase SDK `createUserWithEmailAndPassword`.
2. Send verification email using `sendEmailVerification`.
3. Create/synchronize the D1 application profile using the authenticated Firebase ID token.
4. Keep application status pending until email verification is confirmed.
5. After verification, refresh the user's ID token and synchronize the verified state with the backend.
6. Backend enforces verified-email and active-profile requirements.

### Login and logout

- Login with Firebase SDK `signInWithEmailAndPassword`.
- Firebase SDK manages ID-token refresh.
- Send ID token as Bearer authorization for API calls.
- Logout with Firebase SDK `signOut`.
- Do not create a parallel D1 password/session cookie system.

### Email verification and password reset

Use Firebase's action-code flow with custom action handler pages hosted on vandenboom.icu, for example:

- `/verify-email/`
- `/reset-password/`

Use Firebase SDK functions such as `applyActionCode`, `verifyPasswordResetCode`, and `confirmPasswordReset`. Handle action modes and invalid/expired codes safely. Firebase action links carry an action code in their query parameters; do not log it, expose it to analytics, or forward it in referrers. Use no-store/no-referrer protections, no third-party scripts on these pages, and clear sensitive URL state from browser history as early as the flow safely permits. Show a deliberate confirmation step where appropriate.

Use Firebase's built-in email templates initially. Custom SMTP can be configured later in Firebase Authentication email-template settings if branded delivery or a different provider is needed. Do not integrate Brevo before there is a concrete requirement.

## Existing implementation and migration impact

The current branch contains a custom authentication system:

- PBKDF2-HMAC-SHA-256 password hashing (600,000 iterations);
- custom D1 sessions and `__Host-vdb_session` cookie;
- custom email-verification and password-reset token tables;
- custom login/register/logout/me/verification endpoints;
- SimpleWebAuthn passkey endpoints coupled to the custom session model.

These components must be migrated deliberately. Do not leave both systems active as competing authorities.

### Password hash compatibility

The existing custom hashes use PBKDF2-SHA-256 with 600,000 rounds, a 16-byte salt, and a 256-bit result. Firebase's documented PBKDF2_SHA256 import configuration has a maximum rounds value of 120,000. Therefore the current 600,000-round hashes cannot be imported directly using that Firebase configuration.

Do not export plaintext passwords or weaken the existing hashes to force an import. The last known handoff said Production D1 had no auth migrations applied, but verify the actual Preview and Production account state before choosing the migration path. If real users exist, plan a controlled password reset/re-enrollment or another explicitly validated migration strategy. Existing Preview test users can be recreated.

### Passkeys

The existing `functions/api/auth/passkeys.ts` endpoint is still present on the feature branch and uses the legacy D1 session model. It must be treated as an exposed legacy route, not merely assumed dormant. Before release, confirm no frontend references remain, then disable/remove the route and related legacy session code in a controlled Preview change. Keep the existing `passkeys` and `webauthn_challenges` tables during the rollback window. The current custom WebAuthn endpoints are coupled to the old D1 session model and cannot simply be assumed to work with Firebase identity. Design passkey support as a separate phase after the core Firebase flow is stable. Do not claim compatibility without a tested design.

### D1 schema cleanup

The old `/api/auth/login`, `/api/auth/logout`, `/api/auth/register`, `/api/auth/verify-email`, and `/api/auth/passkeys` routes remain in the current branch. They are not used by the Firebase frontend path, but must be checked for remaining references and retired before Production cutover so the custom D1 authentication system is not left exposed as a parallel authority.

Initially add `firebase_uid` and preserve existing profile/role data. Stop using `password_hash`, custom session tables, and custom verification/reset token tables only after the Firebase flow is fully tested. Keep old schema/data during a rollback window. Drop obsolete columns/tables only after explicit review and a tested backup/rollback plan.

## Firebase project setup

The existing Firebase project is configured for this website:

- Project ID: `vandenboom-icu` (Spark plan).
- Registered Web app nickname: `vandenboom.icu`.
- Web app ID: `1:354105323540:web:c8c50c1fa9d29b1ca23701`.
- Email/Password and Google sign-in providers are enabled.
- Authorized domains include `vandenboom.icu` and `feature-user-accounts-auth.backup-website.pages.dev`, plus Firebase defaults.
- Analytics is not linked.
- Public Web SDK configuration is recorded in `static/firebase-config.js`.
- Cloudflare Pages Preview and Production have `FIREBASE_PROJECT_ID=vandenboom-icu`.

Firebase verification and password-reset templates were reviewed; both currently use Firebase's default action links. The site sends these emails with the Firebase SDK and does not implement custom action-code handlers yet. Do not commit service-account credentials or private keys.

## Cost and quota notes

The initial design is intended to remain on Firebase Spark at no cost. Firebase Authentication has documented per-operation limits, including verification and password-reset email quotas, and abuse protections. Spark does not provide the same SLA as paid Identity Platform. Recheck current official quotas and terms during setup; do not promise unlimited email delivery or an uptime SLA.

Firebase built-in emails avoid needing Brevo for the initial release. If custom SMTP is later selected, review provider pricing and domain authentication first.

## Implementation phases

1. **Firebase project/configuration:** existing project, Web app, Email/Password and Google providers, and stable authorized domains are configured; templates reviewed and default action links retained.
2. **Backend token verification:** shared `jose` verifier validates Firebase tokens against Google's Secure Token keys and project claims.
3. **D1 mapping:** unique `firebase_uid` column and index are applied on Preview only; `/api/auth/profile` provisions/links profiles and `/api/auth/me` enforces verified email and active status.
4. **Frontend migration:** Firebase SDK initialization, register, login, Google sign-in, account page, logout, and password-reset email request are implemented.
5. **Email actions:** Firebase default verification and reset links are used. Custom action-code handlers are not implemented.
6. **Security/testing:** Preview end-to-end and security checks remain. Production D1 and authentication flows remain untouched.
7. **Retirement:** remove old password/session/token flows only after successful Preview validation and rollback review; handle passkeys separately.

## Preview acceptance criteria

- Registration and login work using Firebase SDK.
- Firebase verification email is delivered and action handler works.
- Unverified users cannot access protected application endpoints.
- Valid ID tokens are accepted; invalid, expired, wrong-audience, wrong-issuer, or wrong-signature tokens are rejected.
- Backend derives UID/email only from verified claims.
- D1 profile is mapped to the correct Firebase UID.
- Suspended profiles are denied; roles come only from D1.
- Password reset works end-to-end.
- Logout clears Firebase client state and protected calls fail after token expiry/sign-out.
- No passwords, ID tokens, refresh tokens, action codes, or API secrets are logged.
- Production D1 and authentication flows remain untouched; only the Firebase project ID environment variable has been added in Production. `main` remains untouched.

## Next action

Run the Preview registration, email verification, login, account, and password-reset flows, then review the corresponding security checks. The latest Pages build for `feature/user-accounts-auth` succeeded. The Firebase project ID is configured in both Cloudflare Pages environments; the Preview D1 mapping column is applied. Keep Production authentication flows and D1 untouched until Preview is validated.

## Legacy authentication retirement — 2026-12-30

The obsolete D1 password/session login, logout, registration, email-token verification and D1/WebAuthn passkeys API routes were removed from the Firebase migration feature branch after checking the relevant frontend, account, admin and middleware files for references. The old verification-page script no longer calls the D1 verification endpoint. Firebase email verification and password reset remain implemented through Firebase action codes handled by `static/auth-action.js`. D1 legacy tables are intentionally retained during the rollback/audit window; this change does not delete database data or affect Production. Preview deployment and regression tests must pass before any Production consideration.


## Account deletion recovery requirement

The existing delete endpoint currently removes D1 records before the browser deletes the Firebase identity. This ordering avoids trying to use an invalidated Firebase token after identity deletion, but it creates a partial-failure case if Firebase deletion fails after D1 cleanup. Production readiness requires a two-phase design: a fresh-authenticated prepare endpoint issues a short-lived, single-use deletion intent while leaving the D1 profile intact; the browser deletes the Firebase identity; then a one-time finalize endpoint consumes the intent and deletes the D1 profile and dependent data. If Firebase deletion fails, no finalize call occurs and the D1 profile remains intact. Implement the intent store via a Preview-only migration, hash stored tokens, bind intents to Firebase UID, expire quickly, enforce single use, rate-limit, and test retry/network-loss cases.

## Two-phase account deletion

The feature branch implements a prepare/delete/finalize flow:

1. After Firebase reauthentication, `POST /api/auth/account/prepare-delete` verifies a fresh Firebase token, verified email, active D1 profile and administrator safeguards. It creates a random 256-bit deletion intent, stores only its SHA-256 hash and sets a ten-minute expiry.
2. The browser stores the intent in sessionStorage and deletes the Firebase identity using the Firebase SDK.
3. The browser calls `POST /api/auth/account/finalize-delete`. The endpoint validates same-origin JSON, consumes the one-time intent and deletes the associated D1 records in a D1 batch.
4. A repeated finalize request is idempotent while the consumed intent remains in the table. The browser retries finalization within the current session.

The former `DELETE /api/auth/account` endpoint is retired (HTTP 410). Migration `0005_account_deletion_intents.sql` is committed but must be applied to Preview before this flow can work. It has not been applied to any database. Do not apply it to Production.

Residual recovery limitation: if Firebase deletion succeeds and the browser session is lost before D1 finalization, the D1 profile can remain orphaned. Same-session retry is implemented, but no scheduled server-side recovery mechanism exists. Preview migration, deployment and end-to-end tests are outstanding.


## Implementation checkpoint — 2026-12-30

- Preview-only migration `0005_account_deletion_intents.sql` has been applied successfully to `vandenboom-icu-preview`; the intent table and expiry index were verified. Production D1 remains untouched.
- The two-phase account deletion implementation is present on `feature/user-accounts-auth` and deployed to Preview. The known residual case remains: browser-session loss after Firebase identity deletion but before D1 finalization can leave an orphaned D1 profile.
- Password-reset requests use Firebase SDK `sendPasswordResetEmail`. The user observed the UI success message but did not receive the email. That UI response is not proof of delivery because Firebase may suppress account-existence disclosure.
- Preview D1 has a Firebase-UID-linked profile for the test account with pending application status and no recorded email verification. D1 state cannot establish Firebase Auth user existence or mail delivery.
- The reset UI now provides safe localized diagnostics for common Firebase errors and logs only error code/name.
- Next: use the configured Firebase ChatGPT integration from the user's laptop/desktop (reported unavailable on iPad) to inspect Auth user existence/disabled state, Email/Password provider, authorized domains, reset template/action URL and available delivery evidence. Then validate actual email receipt and action-code completion on Preview.
- Latest branch commit: `e10f71d6b7ee98c51fd6e0b993a479e4a3aae5dd`; latest successful Preview deployment: `https://5af259f6.backup-website.pages.dev`. Production and `main` remain untouched.
