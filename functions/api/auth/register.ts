import { hashPassword, json, randomToken, sha256, validEmail, sendTransactionalEmail, checkRateLimit, type AuthEnv } from "../../lib/auth";

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  let stage = "origin-check";
  let userId: string | null = null;

  try {
    if (request.headers.get("Origin") !== (env.AUTH_ORIGIN ?? new URL(request.url).origin)) {
      return json({ error: "Invalid request origin" }, 403);
    }

    stage = "rate-limit";
    if (!(await checkRateLimit(request, env, "register", 10, 900))) {
      return json({ error: "Too many attempts. Please wait and try again." }, 429, { "Retry-After": "900" });
    }

    stage = "email-configuration";
    if (!env.EMAIL_API_TOKEN || !env.AUTH_FROM) {
      return json({ error: "Registration email delivery is not configured yet" }, 503);
    }

    stage = "parse-request";
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request" }, 400);
    }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = body.password;
    if (!validEmail(email) || typeof password !== "string" || password.length < 12 || password.length > 128) {
      return json({ error: "Enter a valid email address and a password of 12–128 characters." }, 400);
    }

    stage = "existing-account-check";
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if (existing) {
      return json({ ok: true, message: "If this address can be registered, a verification email will be sent." }, 202);
    }

    stage = "password-hashing";
    const passwordHash = await hashPassword(password);

    stage = "token-generation";
    userId = crypto.randomUUID();
    const token = randomToken();
    const tokenHash = await sha256(token);
    const expires = Math.floor(Date.now() / 1000) + 60 * 60;

    stage = "create-user";
    await env.DB.prepare("INSERT INTO users (id,email,password_hash,status,role) VALUES (?,?,?,'pending','user')")
      .bind(userId, email, passwordHash).run();

    stage = "create-verification-token";
    await env.DB.prepare("INSERT INTO email_verification_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)")
      .bind(crypto.randomUUID(), userId, tokenHash, expires).run();

    stage = "send-verification-email";
    const link = `${env.AUTH_ORIGIN ?? new URL(request.url).origin}/verify-email?token=${encodeURIComponent(token)}`;
    await sendTransactionalEmail(
      env,
      email,
      "Verify your vandenboom.icu account",
      `Verify your email address within 60 minutes: ${link}`,
      `<p>Thanks for creating an account.</p><p><a href="${link}">Verify your email address</a></p><p>This link expires in 60 minutes. If you did not request this, ignore this email.</p>`
    );

    return json({ ok: true, message: "If this address can be registered, a verification email will be sent." }, 202);
  } catch (error) {
    // Log only a fixed stage label and error class. Never log request bodies,
    // email addresses, passwords, tokens, headers, or provider response bodies.
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error("[auth-register] failed", { stage, errorType });

    if (userId) {
      try {
        await env.DB.prepare("DELETE FROM users WHERE id=?").bind(userId).run();
      } catch {
        console.error("[auth-register] cleanup-failed", { stage: "cleanup", errorType: "CleanupError" });
      }
    }

    return json({ error: "Registration could not be completed. Please try again later.", diagnostic: stage }, 500);
  }
};
