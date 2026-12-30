export interface AuthEnv {
  DB: D1Database;
  FIREBASE_PROJECT_ID?: string;
  AUTH_ORIGIN?: string;
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function randomToken(bytes = 32): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function requestIsSameOrigin(request: Request, env: AuthEnv): boolean {
  const origin = request.headers.get("Origin");
  const expected = env.AUTH_ORIGIN ?? new URL(request.url).origin;
  return !!origin && origin === expected;
}

export async function checkRateLimit(request: Request, env: AuthEnv, scope: string, limit: number, windowSeconds: number): Promise<boolean> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const bucket = `${scope}:${await sha256(ip)}`;
  const now = Math.floor(Date.now()/1000);
  const cutoff = now - windowSeconds;
  const row = await env.DB.prepare(
    "INSERT INTO auth_rate_limits (bucket,window_started_at,request_count) VALUES (?,?,1) ON CONFLICT(bucket) DO UPDATE SET request_count=CASE WHEN window_started_at<=? THEN 1 ELSE request_count+1 END, window_started_at=CASE WHEN window_started_at<=? THEN excluded.window_started_at ELSE window_started_at END RETURNING request_count"
  ).bind(bucket,now,cutoff,cutoff).first<{request_count:number}>();
  return !!row && row.request_count <= limit;
}
