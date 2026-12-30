import { json, sha256, type AuthEnv } from "../../../lib/auth";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(request.url).origin;
}

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("__Host-vdb_delete_intent="));
  const token = cookie ? cookie.slice("__Host-vdb_delete_intent=".length) : null;
  const clearCookie = "__Host-vdb_delete_intent=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict";
  if (!token) return json({ ok: true, noPendingIntent: true });
  if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Invalid deletion intent" }, 400);

  try {
    const tokenHash = await sha256(token);
    const intent = await env.DB.prepare(
      "SELECT id,user_id,expires_at,consumed_at FROM account_deletion_intents WHERE token_hash=? LIMIT 1"
    ).bind(tokenHash).first<{ id: string; user_id: string; expires_at: number; consumed_at: number | null }>();

    if (!intent) return json({ error: "Deletion intent not found or expired" }, 410, { "Set-Cookie": clearCookie });
    // Retain consumed intents until expiry so a lost response can be retried safely.
    if (intent.consumed_at !== null) return json({ ok: true, alreadyFinalized: true }, 200, { "Set-Cookie": clearCookie });
    const now = Math.floor(Date.now() / 1000);
    if (intent.expires_at < now) return json({ error: "Deletion intent expired" }, 410, { "Set-Cookie": clearCookie });

    // Re-check the last-active-administrator invariant atomically at finalization.
    // The prepare step is not sufficient because another admin could be deleted
    // or suspended between preparation and finalization.
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE account_deletion_intents SET consumed_at=? WHERE id=? AND consumed_at IS NULL AND expires_at>=? AND EXISTS (SELECT 1 FROM users u WHERE u.id=? AND (u.role<>'admin' OR (account_deletion_intents.admin_lock=1 AND (u.status<>'active' OR EXISTS (SELECT 1 FROM users other WHERE other.role='admin' AND other.status='active' AND other.id<>u.id)))))"
      ).bind(now, intent.id, now, intent.user_id),
      env.DB.prepare("DELETE FROM audit_events WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM email_verification_tokens WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM password_reset_tokens WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM passkeys WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM webauthn_challenges WHERE user_id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
      env.DB.prepare("DELETE FROM users WHERE id=? AND EXISTS (SELECT 1 FROM account_deletion_intents WHERE id=? AND consumed_at=?)").bind(intent.user_id, intent.id, now),
    ]);

    const finalState = await env.DB.prepare(
      "SELECT consumed_at FROM account_deletion_intents WHERE id=? LIMIT 1"
    ).bind(intent.id).first<{ consumed_at: number | null }>();
    if (finalState?.consumed_at === null || !finalState) {
      return json({ error: "Deletion was stopped because this account is the last active administrator. Transfer administrator access first." }, 409);
    }
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie });
  } catch {
    return json({ error: "Unable to finalize account deletion" }, 503);
  }
};
