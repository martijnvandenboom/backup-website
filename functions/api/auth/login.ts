import { createSession, json, verifyPassword, validEmail, checkRateLimit, type AuthEnv } from "../../lib/auth";

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (request.headers.get("Origin") !== (env.AUTH_ORIGIN ?? new URL(request.url).origin)) return json({ error: "Invalid request origin" }, 403);
  if (!(await checkRateLimit(request,env,"login",10,900))) return json({ error: "Too many attempts. Please wait and try again." },429,{"Retry-After":"900"});
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body.password;
  if (!validEmail(email) || typeof password !== "string" || password.length > 128) return json({ error: "Invalid email or password" }, 400);
  const user = await env.DB.prepare("SELECT id,password_hash,status,email_verified_at FROM users WHERE email=?")
    .bind(email).first<{ id: string; password_hash: string | null; status: string; email_verified_at: number | null }>();
  if (!user || !user.password_hash || user.status !== "active" || !user.email_verified_at || !(await verifyPassword(password,user.password_hash))) {
    return json({ error: "Invalid email or password, or email address not yet verified." }, 401);
  }
  await env.DB.prepare("UPDATE users SET last_login_at=?,updated_at=? WHERE id=?")
    .bind(Math.floor(Date.now()/1000),Math.floor(Date.now()/1000),user.id).run();
  return createSession(request,env,user.id);
};
