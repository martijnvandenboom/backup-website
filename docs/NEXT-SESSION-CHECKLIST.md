# Next-session checklist

**Starting point:** 2026-12-25 handoff  
**Work only on:** feature/user-accounts-auth  
**Do not touch:** main or Production

## 1. Re-establish the live state

- [ ] Read docs/PROJECT-HANDOFF.md and docs/AUTH-IMPLEMENTATION-STATUS.md.
- [ ] Check the latest commit on feature/user-accounts-auth.
- [ ] Check the latest Cloudflare Pages Preview deployment and its commit.
- [ ] Confirm the Preview D1 binding and environment variables/secrets.
- [ ] Do not assume the deployment ID or commit in the handoff is still the latest.

## 2. Brevo account and sending-domain setup

Ask whether the user has completed free Brevo account creation.

If yes:
- [ ] Open Brevo sender/domain authentication settings.
- [ ] Use a dedicated sending subdomain such as mail.vandenboom.icu if the current Brevo setup supports it.
- [ ] Retrieve the exact DNS records from Brevo; do not invent or approximate them.
- [ ] Add the required DNS records in Cloudflare DNS.
- [ ] Wait for Brevo to verify the domain.
- [ ] Verify the intended sender address, e.g. noreply@mail.vandenboom.icu.
- [ ] Confirm transactional email sending is enabled on the account.
- [ ] Never ask the user to paste the API key into ChatGPT.

If the account is not ready, help complete the setup before editing the application email integration.

## 3. Investigate the PBKDF2 failure independently

The last observed failure is at password-hash-pbkdf2-derive. Email has not been reached.

- [ ] Verify current Cloudflare Workers/Web Crypto documentation for PBKDF2 deriveBits support and applicable CPU/runtime limits.
- [ ] Build or deploy a minimal diagnostic on Preview that tests PBKDF2 derivation independently of D1 and email.
- [ ] Capture safe diagnostics only: exception name, safe error classification, and stage. Never log the password, key material, salt, token, or request body.
- [ ] Determine whether the issue is the algorithm, iteration count, runtime limit, or another concrete cause.
- [ ] Do not weaken password hashing merely to make the test pass.
- [ ] Evaluate supported alternatives if necessary. Supabase Auth was discussed but is not approved as a migration yet.
- [ ] Test password hash and password verification together in Preview.

## 4. Integrate Brevo on Preview

Only after the account, authenticated domain, sender, and API key are ready:

- [ ] Confirm exact current Brevo API request schema.
- [ ] Add BREVO_API_KEY to Preview secrets only.
- [ ] Set AUTH_FROM to the verified sender address in Preview.
- [ ] Update AuthEnv and sendTransactionalEmail in functions/lib/auth.ts.
- [ ] Update registration configuration checks in functions/api/auth/register.ts.
- [ ] Keep provider failure logs safe and non-sensitive.
- [ ] Deploy Preview and verify a transactional test email.
- [ ] Confirm email arrives and sender authentication passes.
- [ ] Do not alter Production secrets or settings.

## 5. Fix verification-token transport

After the blocking runtime and email work, unless security priorities change:

- [ ] Change verification links from query token to URL fragment.
- [ ] Read token from fragment in static/verify-email.js.
- [ ] Clear fragment immediately with history.replaceState.
- [ ] POST token in JSON body.
- [ ] Replace GET handler with POST-only verification API.
- [ ] Add same-origin Origin validation and rate limiting.
- [ ] Ensure GET requests never consume tokens.
- [ ] Confirm no third-party scripts run on the verification page.

## 6. End-to-end Preview test

- [ ] Register with a dedicated test email address.
- [ ] Confirm no password or token appears in URL, browser history, logs, or referrer.
- [ ] Confirm pending user and hashed verification token are stored in Preview D1.
- [ ] Confirm verification email is delivered.
- [ ] Verify the address.
- [ ] Confirm token cannot be reused or used after expiry.
- [ ] Log in with the correct password.
- [ ] Confirm incorrect password is rejected.
- [ ] Confirm session cookie flags and session persistence.
- [ ] Confirm logout/revocation.
- [ ] Confirm profile endpoint only returns the authenticated user's allowed profile fields.
- [ ] Test rate limiting and generic error responses.
- [ ] Inspect Preview logs for sensitive-data leakage.

## 7. Release gate

- [ ] Review all changed files and commits.
- [ ] Review migrations and Preview D1 state.
- [ ] Confirm Production D1 and Production secrets were not changed.
- [ ] Provide the user with a concise test report and remaining risks.
- [ ] Wait for explicit user approval before any merge to main or Production deployment.

## Do not do these things

- Do not ask for API keys or passwords in chat.
- Do not use real/reused passwords for testing.
- Do not assume email delivery is the cause of the PBKDF2 error.
- Do not claim the PBKDF2 root cause until verified.
- Do not consume verification tokens through GET.
- Do not merge or deploy Production without explicit approval.
