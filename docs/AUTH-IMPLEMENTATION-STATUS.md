# Authentication implementation and security status

**Last updated:** 2026-12-25  
**Branch:** feature/user-accounts-auth  
**Assessment:** Incomplete; Preview testing only.

## Implemented or present in the current branch

### Registration endpoint

File: functions/api/auth/register.ts

- Exposes POST.
- Checks request Origin against AUTH_ORIGIN (or request origin fallback).
- Applies a D1-backed rate limit: 10 registration attempts per IP hash per 900 seconds.
- Checks email configuration before proceeding.
- Parses JSON and validates email and password length (12–128 characters).
- Checks for an existing account.
- Hashes the password.
- Generates a random verification token and stores only its SHA-256 hash.
- Creates a pending user and verification-token record.
- Sends a verification email.
- Returns generic registration messaging for existing/new addresses.
- Logs request ID, stage, status, elapsed time, and error type; it should not log credentials or PII.

### Shared authentication helpers

File: functions/lib/auth.ts

- Session cookie name: __Host-vdb_session
- Session lifetime: 14 days
- Cookie attributes include Secure, HttpOnly, SameSite=Lax, and Path=/.
- Session tokens are random and only their SHA-256 hashes are stored in D1.
- Session lookup requires an active user with a verified email.
- Password hashing currently uses PBKDF2-HMAC-SHA-256, 600,000 iterations, a random 16-byte salt, and a 256-bit derived result.
- Password verification accepts iteration counts from 100,000 through 1,000,000.
- D1-backed rate limiting hashes the client IP before using it as a bucket key.

### Frontend hardening

Recent branch commits explicitly set registration and login forms to POST with API actions, add referrer/no-store protections, and dynamically import the SimpleWebAuthn browser library so a top-level CDN import cannot prevent authentication form setup.

## Current blocking defect: PBKDF2 derivation

The latest known Preview registration test returned HTTP 500 with diagnostic stage:

password-hash-pbkdf2-derive

The diagnostic instrumentation showed that importing the PBKDF2 key succeeds and the failure occurs at crypto.subtle.deriveBits.

This means the request fails before:
- verification-token creation,
- user insertion,
- verification-email composition,
- email provider invocation.

Do not troubleshoot Brevo recipient verification or email delivery as the explanation for this specific observed failure. Email sending has not yet been reached in this failing request.

The exact platform/runtime cause has not yet been proven. Earlier discussion mentioned possible Cloudflare Workers CPU/iteration limits, but that explanation must be verified against current Cloudflare documentation and/or a minimal Preview reproduction before being treated as fact.

Do not silently reduce the password-hashing work factor or replace the password hashing algorithm with a weaker/custom implementation. Evaluate a secure, supported approach and test both hashing and verification in the actual Preview runtime. Supabase Auth was discussed as a possible managed alternative, but the user has not approved migrating authentication to Supabase.

## Email provider decision: try Brevo

The user agreed to try Brevo for transactional email first.

Known plan information from prior research (recheck current vendor documentation before relying on limits):
- Brevo Free was reported as offering 300 email sends per day.
- Transactional email API is available.
- A custom sending domain must be authenticated and the sender address verified.
- A subdomain such as mail.vandenboom.icu was suggested for sending identity.
- API endpoint discussed: POST https://api.brevo.com/v3/smtp/email
- Authentication header: api-key
- SMTP credentials and API keys are distinct.

User has not yet confirmed that a Brevo account has been created. Do not change the code to use Brevo until the account/domain/sender setup is ready.

### Planned integration shape

When approved and configured:
- Add BREVO_API_KEY to AuthEnv.
- Use AUTH_FROM as the authenticated sender address.
- Send via Brevo's transactional email API.
- Store the API key as a Cloudflare Pages Preview secret only; never ask the user to paste it into chat.
- Verify that the connected Cloudflare integration can create/update Preview secrets securely. If not, guide the user through the Cloudflare dashboard secret field on iPad.
- Update the registration configuration check to require BREVO_API_KEY and AUTH_FROM.
- Handle provider errors without logging secrets, message contents, or recipient PII.
- Keep Production secrets and configuration unchanged.
- Do not remove the existing Cloudflare EMAIL_API_TOKEN secret from Production as part of this Preview work.

Potential request body fields discussed: sender, to, subject, textContent, htmlContent. Verify against current Brevo API documentation at implementation time.

## Known security gap: verification token in URL and GET

Current implementation has a bearer token in the URL:

- functions/api/auth/register.ts builds a link with ?token=...
- static/verify-email.js reads the token from location.search and calls GET /api/auth/verify-email?token=...
- functions/api/auth/verify-email.ts exports onRequestGet and consumes the token.

This is not acceptable as the final design. Query-string tokens can leak through browser history, logs, analytics, screenshots, and referrer handling. GET link scanners may also follow links automatically and consume one-time tokens.

Required remediation:
1. Put the token in the URL fragment, e.g. /verify-email#token=... . Fragments are not sent in the HTTP request.
2. On page load, read the token from the fragment.
3. Immediately clear the fragment with history.replaceState before making the API request.
4. POST the token in a JSON request body to /api/auth/verify-email.
5. Change the API handler to POST only; do not consume tokens on GET.
6. Check same-origin Origin on the POST.
7. Keep no-store and no-referrer protections on the page and API response.
8. Ensure no third-party scripts or analytics execute on the verification page.
9. Add rate limiting to verification attempts.
10. Keep tokens single-use, expiring, and stored only as hashes.

Do this after the immediate PBKDF2 and Brevo work unless the user reprioritizes it.

## Previous password-in-URL incident

A prior registration attempt exposed the password in the URL because the frontend module failed at a top-level import from the SimpleWebAuthn CDN before form handlers were installed. The browser then used the form's default GET behavior.

The branch was hardened by:
- setting registration and login forms to method POST with explicit API actions;
- dynamically importing the browser WebAuthn library;
- adding referrer and no-store hints;
- adding frontend/backend diagnostic reporting.

Any password that appeared in a URL must be treated as compromised and changed anywhere it was reused. Clear the affected browser history. Do not claim this is fully resolved until a regression test confirms that failed JavaScript cannot cause a GET submission containing form fields.

## Email configuration history

Cloudflare Email Sending was configured earlier:
- daily quota reported as 200;
- recipient mode reported as verified_only on Free;
- AUTH_FROM was set to noreply@vandenboom.icu;
- EMAIL_API_TOKEN existed as an encrypted secret in Preview and Production;
- usage was zero at the last check.

The registration failure at password-hash-pbkdf2-derive occurs before email sending. Do not confuse the previous Cloudflare recipient-verification investigation with the current PBKDF2 failure.

## Security acceptance checks before real-user launch

- Registration and login never send credentials in URL/query strings, including JavaScript failure paths.
- Password hashing and verification both succeed in Preview using a supported secure configuration.
- Passwords are never stored or logged in plaintext.
- Verification tokens are not sent in query strings and cannot be consumed by GET/link scanners.
- Verification tokens are single-use, expire, and are stored only as hashes.
- Session cookie is Secure, HttpOnly, SameSite, and scoped correctly.
- Session invalidation/logout works.
- Origin/CSRF checks are present on state-changing endpoints.
- Rate limits cover registration, login, and verification.
- API responses do not leak whether an account exists unnecessarily.
- Auth pages and responses use no-store and no-referrer policies.
- No third-party analytics/scripts run on credential or token pages.
- D1 queries are parameterized.
- Logs contain no passwords, tokens, API keys, session cookies, or email addresses.
- Preview tests cover success, invalid input, duplicate registration, wrong password, expired token, reused token, rate limits, and provider failure.
- Production remains unchanged until explicit user approval.
