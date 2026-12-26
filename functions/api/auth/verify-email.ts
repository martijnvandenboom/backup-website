import { json, sha256, type AuthEnv } from "../../lib/auth";

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Invalid or expired verification link." }, 400);
  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now()/1000);
  const row = await env.DB.prepare("SELECT id,user_id FROM email_verification_tokens WHERE token_hash=? AND consumed_at IS NULL AND expires_at>? LIMIT 1")
    .bind(tokenHash,now).first<{id:string;user_id:string}>();
  if (!row) return json({ error: "Invalid or expired verification link." }, 400);
  const result = await env.DB.batch([
    env.DB.prepare("UPDATE email_verification_tokens SET consumed_at=? WHERE id=? AND consumed_at IS NULL").bind(now,row.id),
    env.DB.prepare("UPDATE users SET email_verified_at=?,status='active',updated_at=? WHERE id=? AND status='pending'").bind(now,now,row.user_id),
    env.DB.prepare("DELETE FROM email_verification_tokens WHERE user_id=? AND id<>?").bind(row.user_id,row.id)
  ]);
  if (!result[0]?.meta.changes) return json({ error: "This verification link has already been used." }, 409);
  return json({ ok: true, message: "Email address verified. You can now sign in." });
};
