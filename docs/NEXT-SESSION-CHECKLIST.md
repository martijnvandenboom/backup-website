# Next-session checklist — Firebase Authentication migration

**Starting point:** 2026-12-25  
**Repository:** martijnvandenboom/backup-website  
**Work only on:** `feature/user-accounts-auth`  
**Do not touch:** `main` or Production  
**Architecture:** [FIREBASE-MIGRATION-ARCHITECTURE.md](FIREBASE-MIGRATION-ARCHITECTURE.md)

## 1. Re-establish live state

- [ ] Read `docs/PROJECT-HANDOFF.md`, `docs/AUTH-IMPLEMENTATION-STATUS.md`, and this checklist.
- [ ] Check the latest commit on `feature/user-accounts-auth`.
- [ ] Check latest Cloudflare Pages Preview deployment and associated commit.
- [ ] Confirm Preview D1 binding and environment configuration.
- [ ] Verify actual Preview and Production user/account state before planning migration.
- [ ] Treat deployment IDs and earlier status statements as historical until refreshed.

## 2. Create/configure Firebase project (user dashboard step)

- [ ] Create Firebase project named `vandenboom-icu-auth`.
- [ ] Choose Spark/no-cost plan; do not enable paid services without explicit approval.
- [ ] Keep Google Analytics disabled initially.
- [ ] Register a Firebase Web app.
- [ ] Enable Authentication > Sign-in method > Email/Password.
- [ ] Add `vandenboom.icu` to authorized domains.
- [ ] Select/configure a stable Preview hostname. Hashed Cloudflare Pages deployment hostnames change; do not rely on one old hash URL.
- [ ] Configure sender name, From address, Reply-to, and built-in email templates.
- [ ] Record the Firebase project ID and public Web app configuration (not service-account credentials).
- [ ] Never paste secrets or private keys into ChatGPT or commit them to Git.

## 3. Implement backend ID-token verification

- [ ] Add a shared Firebase ID-token verifier using a maintained JWT library such as `jose`.
- [ ] Fetch/cache Google's public signing keys safely.
- [ ] Validate RS256 signature and `kid`.
- [ ] Validate `aud` = Firebase project ID.
- [ ] Validate `iss` = `https://securetoken.google.com/<projectId>`.
- [ ] Validate `exp`, `iat`, `auth_time`, and non-empty `sub`.
- [ ] Require `email_verified` for protected endpoints that need verified identity.
- [ ] Derive Firebase UID/email from verified claims only.
- [ ] Read role/status from D1; reject suspended profiles.
- [ ] Do not add a service-account private key for ordinary ID-token verification.

## 4. D1 profile mapping (Preview only)

- [ ] Inspect existing schema and account counts in Preview and Production without exposing PII.
- [ ] Create a Preview migration adding unique `firebase_uid` to `users`.
- [ ] Retain existing internal profile ID and profile/role/status data.
- [ ] Implement safe first-login/profile provisioning.
- [ ] Prevent client-side role assignment.
- [ ] Verify verified-email and active-profile requirements.
- [ ] Keep legacy tables/columns during the migration and rollback window.

## 5. Migrate frontend and email action flows

- [ ] Add Firebase Web SDK initialization/configuration.
- [ ] Implement registration using `createUserWithEmailAndPassword`.
- [ ] Send verification using `sendEmailVerification`.
- [ ] Implement login using `signInWithEmailAndPassword`.
- [ ] Implement logout using Firebase SDK `signOut`.
- [ ] Use Firebase ID token as Bearer token for Pages Function API calls.
- [ ] Implement password reset using Firebase SDK email action functions.
- [ ] Implement custom action handlers at `/verify-email/` and `/reset-password/`.
- [ ] Handle invalid/expired/reused action codes safely.
- [ ] Do not log action codes or load third-party analytics/scripts on action pages.
- [ ] Use no-store/no-referrer protections and clear sensitive URL state as safely as possible.

## 6. Password migration and passkeys

- [ ] Remember legacy PBKDF2 hashes use 600,000 rounds; Firebase's documented PBKDF2_SHA256 import limit is 120,000 rounds.
- [ ] Do not attempt direct incompatible hash import, export plaintext passwords, or weaken hashes.
- [ ] If real accounts exist, agree on controlled reset/re-enrollment or another validated strategy.
- [ ] Preview test accounts may be recreated.
- [ ] Leave existing SimpleWebAuthn/passkey implementation dormant; design separately after core Firebase flows work.

## 7. Preview acceptance tests

- [ ] Register a dedicated test account.
- [ ] Confirm verification email delivery and successful action-code handling.
- [ ] Confirm unverified users cannot access protected endpoints.
- [ ] Test valid, expired, wrong-audience, wrong-issuer, and invalid-signature ID tokens.
- [ ] Confirm D1 maps the correct Firebase UID to the application profile.
- [ ] Confirm suspended profiles are rejected and role comes from D1 only.
- [ ] Test login, token refresh, logout, and protected API behavior.
- [ ] Test password reset end-to-end.
- [ ] Inspect logs for password/token/action-code/PII leakage.
- [ ] Verify CSP, no-store, no-referrer, and absence of third-party scripts on action pages.
- [ ] Confirm no Production D1, secrets, Pages settings, or `main` changes.

## 8. Retire legacy auth only after validation

- [ ] Stop using custom PBKDF2/password verification.
- [ ] Stop using custom D1 session cookie/session endpoints.
- [ ] Stop using custom verification/reset token flows.
- [ ] Keep schema and data during rollback window.
- [ ] Review backup and rollback before dropping obsolete tables/columns.
- [ ] Revisit passkeys separately.
- [ ] Provide test report and remaining risks.
- [ ] Wait for explicit user approval before merge to `main` or Production deployment.

## Do not do these things

- Do not continue the earlier Brevo-first plan; Firebase built-in emails are the initial choice.
- Do not build parallel custom password/session authentication.
- Do not request or expose secrets in chat.
- Do not change `main` or Production without explicit approval.
- Do not claim production readiness before all acceptance tests pass.
