import { json, sha256, type AuthEnv } from "../../../lib/auth";
import { verifiedFirebaseIdentity } from "../../../lib/firebase";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !!origin && origin === new URL(request.url).origin;
}

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Invalid request origin" }, 403);
  const authorization = request.headers.get("Authorization") || "";
  if (!/^Bearer [A-Za-z0-9._~-]{1,8192}$/.test(authorization)) {
    return json({ error: "Authentication required" }, 401);
  }

  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ error: "Authentication required" }, 401);

  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("__Host-vdb_delete_intent="));
  const token = cookie ? cookie.slice("__Host-vdb_delete_intent=".length) : null;
  const clearCookie = "__Host-vdb_delete_intent=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict";
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return json({ ok: true, noPendingIntent: true }, 200, { "Set-Cookie": clearCookie });
  }

  try {
    const intent = await env.DB.prepare(
      "SELECT id,firebase_uid,consumed_at FROM account_deletion_intents WHERE token_hash=? LIMIT 1"
    ).bind(await sha256(token)).first<{ id: string; firebase_uid: string; consumed_at: number | null }>();
    if (!intent) return json({ ok: true, noPendingIntent: true }, 200, { "Set-Cookie": clearCookie });
    if (intent.firebase_uid !== identity.uid || intent.consumed_at !== null) {
      return json({ error: "Deletion intent cannot be cancelled" }, 409);
    }
    await env.DB.prepare(
      "DELETE FROM account_deletion_intents WHERE id=? AND firebase_uid=? AND consumed_at IS NULL"
    ).bind(intent.id, identity.uid).run();
    return json({ ok: true, cancelled: true }, 200, { "Set-Cookie": clearCookie });
  } catch {
    return json({ error: "Unable to cancel account deletion" }, 503);
  }
};
