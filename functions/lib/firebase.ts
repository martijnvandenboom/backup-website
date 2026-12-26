import { createRemoteJWKSet, jwtVerify } from "jose";
import type { AuthEnv } from "./auth";

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export interface FirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  authTime: number;
}

export async function verifiedFirebaseIdentity(
  request: Request,
  env: AuthEnv
): Promise<FirebaseIdentity | null> {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not configured");

  const authorization = request.headers.get("Authorization") ?? "";
  const match = authorization.match(/^Bearer ([A-Za-z0-9._~-]+)$/);
  if (!match || match[1].length > 8192) return null;

  try {
    const { payload, protectedHeader } = await jwtVerify(match[1], FIREBASE_JWKS, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      maxTokenAge: "1h",
      clockTolerance: 30,
      requiredClaims: ["sub", "iat", "exp", "auth_time"],
    });

    const now = Math.floor(Date.now() / 1000);
    if (
      protectedHeader.alg !== "RS256" ||
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      typeof payload.iat !== "number" ||
      payload.iat > now + 30 ||
      typeof payload.auth_time !== "number" ||
      payload.auth_time <= 0 ||
      payload.auth_time > now + 30 ||
      typeof payload.email !== "string" ||
      payload.email.length > 254
    ) {
      return null;
    }

    return {
      uid: payload.sub,
      email: payload.email.trim().toLowerCase(),
      emailVerified: payload.email_verified === true,
      authTime: payload.auth_time,
    };
  } catch {
    return null;
  }
}
