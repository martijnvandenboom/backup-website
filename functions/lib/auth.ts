export interface AuthEnv {
  DB: D1Database;
  FIREBASE_PROJECT_ID?: string;
  EMAIL_API_TOKEN?: string;
  AUTH_FROM?: string;
  AUTH_ORIGIN?: string;
  AUTH_RP_ID?: string;
  AUTH_RP_NAME?: string;
}

export async function sendTransactionalEmail(env: AuthEnv, to: string, subject: string, textBody: string, htmlBody: string): Promise<void> {
  if (!env.EMAIL_API_TOKEN || !env.AUTH_FROM) throw new Error("Email delivery is not configured");
  const response = await fetch("https://api.cloudflare.com/client/v4/accounts/d85f8728d48d2b58d1e4df83d905577d/email/sending/send", {
    method: "POST",
    headers: { "Authorization": `Bearer ${env.EMAIL_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.AUTH_FROM, to, subject, text: textBody, html: htmlBody }),
  });
  if (!response.ok) throw new Error("Email delivery failed");
}

export const SESSION_COOKIE = "__Host-vdb_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 14;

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

export async function hashPassword(password: string, onStage?: (stage: string) => void): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  onStage?.("password-hash-import-key");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  onStage?.("password-hash-pbkdf2-derive");
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600_000 }, key, 256);
  const hex = (v: Uint8Array) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
  return `pbkdf2-sha256$600000$${hex(salt)}$${hex(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, iterationsText, saltHex, expectedHex] = stored.split("$");
  if (algorithm !== "pbkdf2-sha256" || !iterationsText || !saltHex || !expectedHex) return false;
  const iterations = Number(iterationsText);
  if (!Number.isInteger(iterations) || iterations < 100_000 || iterations > 1_000_000) return false;
  const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)?.map((v) => parseInt(v, 16)) ?? []);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations }, key, 256);
  const actual = new Uint8Array(bits);
  const expected = fromHex(expectedHex);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export function requestIsSameOrigin(request: Request, env: AuthEnv): boolean {
  const origin = request.headers.get("Origin");
  const expected = env.AUTH_ORIGIN ?? new URL(request.url).origin;
  return !!origin && origin === expected;
}

export async function createSession(request: Request, env: AuthEnv, userId: string): Promise<Response> {
  const raw = randomToken();
  const id = crypto.randomUUID();
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  await env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,expires_at,user_agent) VALUES (?,?,?,?,?)")
    .bind(id, userId, await sha256(raw), expires, request.headers.get("User-Agent")?.slice(0, 512) ?? null).run();
  return json({ ok: true }, 200, {
    "Set-Cookie": `${SESSION_COOKIE}=${raw}; Path=/; Max-Age=${SESSION_SECONDS}; Secure; HttpOnly; SameSite=Lax`,
  });
}

export async function getSessionUser(request: Request, env: AuthEnv): Promise<{ id: string; email: string; role: string } | null> {
  const cookie = request.headers.get("Cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([a-f0-9]{64})(?:;|$)`));
  if (!match) return null;
  const tokenHash = await sha256(match[1]);
  const row = await env.DB.prepare(
    "SELECT u.id,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND u.status='active' AND u.email_verified_at IS NOT NULL LIMIT 1"
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first<{ id: string; email: string; role: string }>();
  if (row) await env.DB.prepare("UPDATE sessions SET last_seen_at=? WHERE token_hash=?").bind(Math.floor(Date.now()/1000), tokenHash).run();
  return row ?? null;
}

export function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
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
