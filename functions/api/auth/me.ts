import { json, type AuthEnv } from "../../lib/auth";
import { verifiedFirebaseIdentity } from "../../lib/firebase";

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ authenticated: false }, 401);
  if (!identity.emailVerified) return json({ authenticated: false, error: "Verify your email address first" }, 403);

  const user = await env.DB.prepare(
    "SELECT id,email,role,status,first_name,last_name,display_name,phone,country,address,birth_date,preferred_language FROM users WHERE firebase_uid=? LIMIT 1"
  ).bind(identity.uid).first<{
    id: string;
    email: string;
    role: string;
    status: string;
    first_name: string | null;
    last_name: string | null;
    display_name: string | null;
    phone: string | null;
    country: string | null;
    address: string | null;
    birth_date: string | null;
    preferred_language: string | null;
  }>();

  if (!user || user.status !== "active") {
    return json({ authenticated: false, error: "Application profile is not active" }, 403);
  }

  return json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      profile: {
        firstName: user.first_name,
        lastName: user.last_name,
        displayName: user.display_name,
        phone: user.phone,
        country: user.country,
        address: user.address,
        birthDate: user.birth_date,
        preferredLanguage: user.preferred_language,
      },
    },
  });
};
