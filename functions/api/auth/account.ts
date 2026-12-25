import { json, type AuthEnv } from "../../lib/auth";
import { verifiedFirebaseIdentity } from "../../lib/firebase";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(request.url).origin;
}

export const onRequestDelete: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);

  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ error: "Authentication required" }, 401);
  if (!identity.emailVerified) return json({ error: "A verified email address is required" }, 403);

  const now = Math.floor(Date.now() / 1000);
  if (now - identity.authTime > 5 * 60) {
    return json({ error: "Recent sign-in required. Re-authenticate and try again." }, 403);
  }

  try {
    const profile = await env.DB.prepare(
      "SELECT id FROM users WHERE firebase_uid=? LIMIT 1"
    ).bind(identity.uid).first<{ id: string }>();

    if (!profile) return json({ ok: true });

    await env.DB.batch([
      env.DB.prepare("DELETE FROM audit_events WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM email_verification_tokens WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM passkeys WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM webauthn_challenges WHERE user_id=?").bind(profile.id),
      env.DB.prepare("DELETE FROM users WHERE id=?").bind(profile.id),
    ]);
    return json({ ok: true });
  } catch {
    return json({ error: "Unable to remove the account profile" }, 503);
  }
};