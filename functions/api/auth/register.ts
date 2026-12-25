import { hashPassword, json, randomToken, sha256, validEmail, sendTransactionalEmail, checkRateLimit, type AuthEnv } from "../../lib/auth";

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();
  let stage = "request-received";
  let userId: string | null = null;

  const mark = (next: string) => {
    stage = next;
    console.info("[auth-register]", { requestId, stage, status: "started", elapsedMs: Date.now() - startedAt });
  };
  const complete = () => {
    console.info("[auth-register]", { requestId, stage, status: "completed", elapsedMs: Date.now() - startedAt });
  };

  console.info("[auth-register]", { requestId, stage, status: "started", elapsedMs: 0 });

  try {
    mark("origin-validation");
    if (request.headers.get("Origin") !== (env.AUTH_ORIGIN ?? new URL(request.url).origin)) {
      complete();
      return json({ error: "Invalid request origin", requestId }, 403);
    }
    complete();

    mark("rate-limit-check");
    const allowed = await checkRateLimit(request, env, "register", 10, 900);
    complete();
    if (!allowed) return json({ error: "Too many attempts. Please wait and try again.", requestId }, 429, { "Retry-After": "900" });

    mark("email-configuration-check");
    const emailConfigured = Boolean(env.EMAIL_API_TOKEN && env.AUTH_FROM);
    complete();
    if (!emailConfigured) return json({ error: "Registration email delivery is not configured yet", requestId }, 503);

    mark("request-json-parse");
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      complete();
      return json({ error: "Invalid request", requestId }, 400);
    }
    complete();

    mark("input-validation");
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = body.password;
    if (!validEmail(email) || typeof password !== "string" || password.length < 12 || password.length > 128) {
      complete();
      return json({ error: "Enter a valid email address and a password of 12–128 characters.", requestId }, 400);
    }
    complete();

    mark("existing-account-query");
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    complete();
    if (existing) return json({ ok: true, message: "If this address can be registered, a verification email will be sent.", requestId }, 202);

    mark("password-hash");
    const passwordHash = await hashPassword(password, (substage) => mark(substage));
    complete();

    mark("verification-token-generation");
    userId = crypto.randomUUID();
    const token = randomToken();
    const tokenHash = await sha256(token);
    const expires = Math.floor(Date.now() / 1000) + 60 * 60;
    complete();

    mark("user-database-insert");
    await env.DB.prepare("INSERT INTO users (id,email,password_hash,status,role) VALUES (?,?,?,'pending','user')")
      .bind(userId, email, passwordHash).run();
    complete();

    mark("verification-token-database-insert");
    await env.DB.prepare("INSERT INTO email_verification_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)")
      .bind(crypto.randomUUID(), userId, tokenHash, expires).run();
    complete();

    mark("verification-email-compose");
    const link = `${env.AUTH_ORIGIN ?? new URL(request.url).origin}/verify-email?token=${encodeURIComponent(token)}`;
    const textBody = `Verify your email address within 60 minutes: ${link}`;
    const htmlBody = `<p>Thanks for creating an account.</p><p><a href="${link}">Verify your email address</a></p><p>This link expires in 60 minutes. If you did not request this, ignore this email.</p>`;
    complete();

    mark("cloudflare-email-send");
    await sendTransactionalEmail(env, email, "Verify your vandenboom.icu account", textBody, htmlBody);
    complete();

    mark("registration-complete");
    complete();
    return json({ ok: true, message: "If this address can be registered, a verification email will be sent.", requestId }, 202);
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error("[auth-register]", { requestId, stage, status: "failed", errorType, elapsedMs: Date.now() - startedAt });

    if (userId) {
      try {
        mark("rollback-user-record");
        await env.DB.prepare("DELETE FROM users WHERE id=?").bind(userId).run();
        complete();
      } catch {
        console.error("[auth-register]", { requestId, stage: "rollback-user-record", status: "failed", errorType: "CleanupError" });
      }
    }

    return json({
      error: "Registration could not be completed. Please try again later.",
      diagnostic: stage,
      requestId,
    }, 500);
  }
};
