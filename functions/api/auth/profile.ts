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


const EDITABLE_PROFILE_FIELDS: Record<string, { column: string; maxLength: number }> = {
  displayName: { column: "display_name", maxLength: 100 },
  firstName: { column: "first_name", maxLength: 100 },
  lastName: { column: "last_name", maxLength: 100 },
  phone: { column: "phone", maxLength: 40 },
  country: { column: "country", maxLength: 100 },
  address: { column: "address", maxLength: 250 },
  birthDate: { column: "birth_date", maxLength: 10 },
  preferredLanguage: { column: "preferred_language", maxLength: 2 },
};

export const onRequestPatch: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);

  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ error: "Authentication required" }, 401);
  if (!identity.emailVerified) return json({ error: "A verified email address is required" }, 403);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid profile settings" }, 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ error: "Invalid profile settings" }, 400);
  }

  const entries = Object.entries(payload as Record<string, unknown>);
  if (entries.length === 0) return json({ error: "No profile settings were provided" }, 400);

  const updates: string[] = [];
  const values: Array<string | null> = [];
  for (const [key, rawValue] of entries) {
    if (!Object.prototype.hasOwnProperty.call(EDITABLE_PROFILE_FIELDS, key)) {
      return json({ error: "Unsupported profile setting" }, 400);
    }
    const field = EDITABLE_PROFILE_FIELDS[key];
    if (rawValue !== null && typeof rawValue !== "string") {
      return json({ error: "Profile settings must be text" }, 400);
    }
    const value = typeof rawValue === "string" ? rawValue.trim() : null;
    if (value !== null && value.length > field.maxLength) {
      return json({ error: "A profile setting is too long" }, 400);
    }
    if (key === "preferredLanguage" && value !== null && value !== "en" && value !== "nl") {
      return json({ error: "Preferred language must be en or nl" }, 400);
    }
    if (key === "birthDate" && value !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return json({ error: "Birth date must use YYYY-MM-DD" }, 400);
      const date = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || date.getTime() > Date.now()) {
        return json({ error: "Birth date is invalid" }, 400);
      }
    }
    updates.push(field.column + "=?");
    values.push(value || null);
  }

  try {
    const profile = await env.DB.prepare(
      "SELECT status FROM users WHERE firebase_uid=? LIMIT 1"
    ).bind(identity.uid).first<{ status: string }>();
    if (!profile) return json({ error: "Account profile not found" }, 404);
    if (profile.status !== "active") return json({ error: "This account is not active" }, 403);

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "UPDATE users SET " + updates.join(",") + ",updated_at=? WHERE firebase_uid=?"
    ).bind(...values, now, identity.uid).run();
    return json({ ok: true });
  } catch {
    return json({ error: "Unable to update profile settings" }, 503);
  }
};
