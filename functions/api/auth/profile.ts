import { json, type AuthEnv } from "../../lib/auth";
import { verifiedFirebaseIdentity } from "../../lib/firebase";

type ProfileRow = {
  id: string;
  firebase_uid: string | null;
  status: string;
};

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
  if (!identity.email) return json({ error: "A verified email address is required" }, 400);

  const now = Math.floor(Date.now() / 1000);
  try {
    const byUid = await env.DB.prepare(
      "SELECT id,firebase_uid,status FROM users WHERE firebase_uid=? LIMIT 1"
    ).bind(identity.uid).first<ProfileRow>();

    if (byUid) {
      if (byUid.status === "suspended") return json({ error: "This account is suspended" }, 403);
      if (identity.emailVerified) {
        await env.DB.prepare(
          "UPDATE users SET email=?,email_verified_at=COALESCE(email_verified_at,?),status=CASE WHEN status='pending' THEN 'active' ELSE status END,last_login_at=?,updated_at=? WHERE id=?"
        ).bind(identity.email, now, now, now, byUid.id).run();
        return json({ ok: true, emailVerified: true, status: byUid.status === "pending" ? "active" : byUid.status });
      }
      return json({ ok: true, emailVerified: false, status: byUid.status });
    }

    const byEmail = await env.DB.prepare(
      "SELECT id,firebase_uid,status FROM users WHERE email=? COLLATE NOCASE LIMIT 1"
    ).bind(identity.email).first<ProfileRow>();

    if (byEmail) {
      if (!identity.emailVerified) {
        return json({ error: "Verify this email address before linking it to an application profile" }, 403);
      }
      if (byEmail.status === "suspended") return json({ error: "This account is suspended" }, 403);
      if (byEmail.firebase_uid && byEmail.firebase_uid !== identity.uid) {
        return json({ error: "This email address is already linked to another Firebase account" }, 409);
      }
      await env.DB.prepare(
        "UPDATE users SET firebase_uid=?,email=?,email_verified_at=COALESCE(email_verified_at,?),status=CASE WHEN status='pending' THEN 'active' ELSE status END,last_login_at=?,updated_at=? WHERE id=?"
      ).bind(identity.uid, identity.email, now, now, now, byEmail.id).run();
      return json({ ok: true, emailVerified: true, status: byEmail.status === "pending" ? "active" : byEmail.status });
    }

    await env.DB.prepare(
      "INSERT INTO users (id,firebase_uid,email,email_verified_at,status,role) VALUES (?,?,?,?,?,'user')"
    ).bind(
      crypto.randomUUID(),
      identity.uid,
      identity.email,
      identity.emailVerified ? now : null,
      identity.emailVerified ? "active" : "pending"
    ).run();

    return json({
      ok: true,
      emailVerified: identity.emailVerified,
      status: identity.emailVerified ? "active" : "pending",
    });
  } catch {
    return json({ error: "Unable to synchronize the application profile" }, 409);
  }
};
