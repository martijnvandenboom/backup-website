import { json, type AuthEnv } from "../../lib/auth";
import { verifiedFirebaseIdentity } from "../../lib/firebase";

async function userIdFor(request: Request, env: AuthEnv): Promise<string | Response> {
  let identity;
  try {
    identity = await verifiedFirebaseIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ authenticated: false }, 401);
  if (!identity.emailVerified) return json({ authenticated: false, error: "Verify your email address first" }, 403);
  const row = await env.DB.prepare(
    "SELECT id FROM users WHERE firebase_uid=? LIMIT 1"
  ).bind(identity.uid).first<{ id: string }>();
  if (!row) return json({ authenticated: false, error: "Application profile not found" }, 403);
  return row.id;
}

async function totals(env: AuthEnv, userId: string) {
  const counts = await env.DB.prepare(
    "SELECT vote, COUNT(*) AS n FROM fitness_votes GROUP BY vote"
  ).all<{ vote: string; n: number }>();
  let yes = 0;
  let no = 0;
  for (const row of counts.results) {
    if (row.vote === "yes") yes = row.n;
    if (row.vote === "no") no = row.n;
  }
  const mine = await env.DB.prepare(
    "SELECT vote FROM fitness_votes WHERE user_id=? LIMIT 1"
  ).bind(userId).first<{ vote: string }>();
  return { yes, no, myVote: mine?.vote ?? null };
}

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const userId = await userIdFor(request, env);
  if (userId instanceof Response) return userId;
  return json(await totals(env, userId));
};

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const userId = await userIdFor(request, env);
  if (userId instanceof Response) return userId;

  let body: { vote?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  if (body.vote !== "yes" && body.vote !== "no") {
    return json({ error: "Vote must be yes or no" }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `INSERT INTO fitness_votes (user_id, vote, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET vote=excluded.vote, updated_at=excluded.updated_at`
  ).bind(userId, body.vote, now, now).run();

  return json({ ok: true, ...(await totals(env, userId)) });
};
