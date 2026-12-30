import { json, randomToken, sha256, type AuthEnv } from "../../../lib/auth";
import { verifiedFirebaseIdentity } from "../../../lib/firebase";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(request.url).origin;
}

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);

  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ error: "Authentication required" }, 401);

  const now = Math.floor(Date.now() / 1000);
  if (now - identity.authTime > 5 * 60) {
    return json({ error: "Recent sign-in required. Re-authenticate and try again." }, 403);
  }

  try {
    const profile = await env.DB.prepare(
      "SELECT id,role,status,email_verified_at FROM users WHERE firebase_uid=? LIMIT 1"
    ).bind(identity.uid).first<{ id: string; role: string; status: string; email_verified_at: number | null }>();

    if (!profile) return json({ error: "Account profile not found" }, 404);
    if (profile.status !== "active" || !identity.emailVerified || !profile.email_verified_at) {
      return json({ error: "An active, verified account is required" }, 403);
    }

    if (profile.role === "admin") {
      const otherAdmins = await env.DB.prepare(
        "SELECT COUNT(*) AS total FROM users WHERE role='admin' AND status='active' AND id<>?"
      ).bind(profile.id).first<{ total: number }>();
      if (!otherAdmins || otherAdmins.total < 1) {
        return json({ error: "Transfer administrator access to another active administrator before deleting this account." }, 409);
      }
    }

    // Remove expired intents so the table does not grow indefinitely.
    await env.DB.prepare("DELETE FROM account_deletion_intents WHERE expires_at<?").bind(now).run();

    const rawToken = randomToken(32);
    const expiresAt = now + 10 * 60;
    try {
      await env.DB.prepare(
        "INSERT INTO account_deletion_intents (id,user_id,firebase_uid,token_hash,expires_at,created_at,admin_lock) VALUES (?,?,?,?,?,?,?)"
      ).bind(crypto.randomUUID(), profile.id, identity.uid, await sha256(rawToken), expiresAt, now, profile.role === "admin" ? 1 : 0).run();
    } catch {
      if (profile.role === "admin") {
        const pending = await env.DB.prepare(
          "SELECT id FROM account_deletion_intents WHERE admin_lock=1 AND consumed_at IS NULL LIMIT 1"
        ).first<{ id: string }>();
        if (pending) {
          return json({ error: "Another administrator deletion is already in progress. Try again after it completes or its intent expires." }, 409);
        }
      }
      throw new Error("Unable to create account deletion intent");
    }

    const cookie = `__Host-vdb_delete_intent=${rawToken}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Strict`;
    return json({ ok: true, expiresAt }, 200, { "Set-Cookie": cookie });
  } catch {
    return json({ error: "Unable to prepare account deletion" }, 503);
  }
};
