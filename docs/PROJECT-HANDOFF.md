# vandenboom.icu — project handoff

**Last updated:** 2026-12-30  
**Repository:** martijnvandenboom/backup-website  
**Working branch:** feature/user-accounts-auth  
**Production branch:** main  
**Status:** Firebase Authentication implementation is present on the feature branch. Security fixes committed 2026-12-30; Preview validation remains. Preview-only.  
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

The last known Preview deployment was `https://1ac540d7.backup-website.pages.dev`; this is historical. Check latest branch head and deployment before testing. The last known Production state had no auth migrations applied; verify before relying on this.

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

Firebase project `vandenboom-icu` is already configured on Spark, the Web SDK is integrated, Email/Password and Google providers are enabled, and Firebase token verification plus D1 profile mapping are implemented. The stable Preview alias is configured. On 2026-12-30, the D1 role was made the sole source of application roles and registration was changed to report profile-provisioning failures. These commits triggered a Preview deployment. Profile settings now include the requested optional address and birth-date fields. Admin APIs authorize from the D1 role mapped to the verified Firebase UID, not from a hardcoded email. The Preview database currently has four profiles and no D1 administrator role; one verified, active Firebase-linked profile matches the previously designated bootstrap account, but the D1 promotion has not been applied. Next: complete a guarded Preview-only first-admin bootstrap, confirm the latest Preview build succeeds, smoke-test public pages and unauthenticated API behavior, then run end-to-end registration, email verification, login, password reset, profile, and account deletion tests. Keep all testing on Preview. Do not change Production D1, Production auth settings, or main.

## Session start checklist

See [NEXT-SESSION-CHECKLIST.md](NEXT-SESSION-CHECKLIST.md).
