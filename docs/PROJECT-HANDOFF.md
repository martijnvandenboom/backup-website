# vandenboom.icu account system — project handoff

**Last updated:** 2026-12-25  
**Repository:** martijnvandenboom/backup-website  
**Working branch:** feature/user-accounts-auth  
**Production branch:** main  
**Status:** Preview-only development; Production must remain untouched until explicit approval.

## Objective

Implement secure user registration, login, email verification, and account profile functionality for vandenboom.icu. The public website is built with Hugo and hosted on Cloudflare Pages. Authentication-related API endpoints use Cloudflare Pages Functions and Cloudflare D1.

The immediate work is to get Preview registration working safely. Do not treat the feature as production-ready.

## Environment

- Cloudflare Pages project: backup-website
- Project ID: b37e60f7-3838-4c71-8c01-4f66b8b96e35
- Cloudflare account ID: d85f8728d48d2b58d1e4df83d905577d
- GitHub repository: martijnvandenboom/backup-website
- Production branch: main
- Preview branch: feature/user-accounts-auth
- Canonical site: https://vandenboom.icu
- Pages project hostname: backup-website.pages.dev
- Hugo build command: hugo --gc --minify --enableGitInfo -b $CF_PAGES_URL
- Build output directory: public
- Hugo version: 0.164.0
- Compatibility date: 2026-07-20

### Preview deployment at last verification

- Deployment ID: 1ac540d7-ed66-4759-9557-f14f7a890b17
- Preview URL: https://1ac540d7.backup-website.pages.dev
- Registration page: https://1ac540d7.backup-website.pages.dev/register/
- Branch: feature/user-accounts-auth
- Commit: 7d1ed281076f3edab45a7f0fa346e388a1542b58
- Deployment stages completed successfully.
- User tested registration; request failed with HTTP 500 at diagnostic stage password-hash-pbkdf2-derive.

Deployment details can change after this handoff. Check the latest branch commit and latest Preview deployment before testing.

## Current architecture and data

- Hugo provides the website pages.
- Cloudflare Pages Functions provide authentication endpoints.
- Cloudflare D1 stores account, session, verification-token, and rate-limit records.
- Preview D1 database: vandenboom-icu-preview
- Preview D1 UUID: a5b44d6f-b585-45d1-8ae3-04b9e7f8a543
- Production D1 database: vandenboom-icu
- Production D1 UUID: 1bbd85a3-e994-4e9f-bfec-05d34a9743ce
- Production D1 has had no migrations applied according to the last known state.

Cloudflare Email Sending was initially configured, but the decision is now to try Brevo for transactional email first. Supabase Auth was discussed as a possible alternative for managed password authentication, but no migration decision has been made.

## Non-negotiable working rules

1. Make changes only on feature/user-accounts-auth.
2. Do not merge, deploy, or change main or Production without the user's explicit approval.
3. Test on Preview before considering any production release.
4. Never request API keys, passwords, tokens, or other secrets in chat.
5. Never put passwords, verification tokens, session tokens, or API keys in URLs.
6. Do not log credentials, email addresses, tokens, authorization headers, or request bodies.
7. Do not tell the user that registration is production-ready until the security gaps and end-to-end tests are complete.
8. The user is working from an iPad in this workflow; prefer connected GitHub/Cloudflare integrations and dashboard instructions over terminal commands.
9. Before editing a file, fetch its latest contents and SHA from the working branch. Preserve any concurrent changes.

## Immediate next actions

See NEXT-SESSION-CHECKLIST.md for the ordered plan.

## Important current facts

- The registration form now explicitly uses POST and the JavaScript sends JSON.
- The previous password-in-URL incident was caused by frontend JavaScript failing before form handlers were installed, allowing the browser's default GET submission. The form hardening was committed, but credentials previously exposed in a URL should be considered compromised and changed anywhere reused.
- The current observed registration failure is during Web Crypto PBKDF2 derivation, after key import. This is separate from email delivery.
- Brevo has been accepted as the next email provider to try, but the user has not yet confirmed account creation or domain authentication.
- Email verification currently places the token in a query parameter and consumes it through GET. This is a known security issue that remains to be fixed.
