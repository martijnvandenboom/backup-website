import { SESSION_COOKIE, json, sha256, type AuthEnv } from "../../lib/auth";

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (request.headers.get("Origin") !== (env.AUTH_ORIGIN ?? new URL(request.url).origin)) return json({ error: "Invalid request origin" }, 403);
  const cookie = request.headers.get("Cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([a-f0-9]{64})(?:;|$)`));
  if (match) await env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE token_hash=?")
    .bind(Math.floor(Date.now()/1000),await sha256(match[1])).run();
  return json({ ok: true },200,{"Set-Cookie":`${SESSION_COOKIE}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`});
};
