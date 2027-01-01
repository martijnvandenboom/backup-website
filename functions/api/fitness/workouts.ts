import { json, type AuthEnv } from "../../../lib/auth";
import { verifiedFirebaseIdentity } from "../../../lib/firebase";
import { randomToken, sha256 } from "../../../lib/auth";

function requireIdentity(request: Request, env: AuthEnv) {
  return verifiedFirebaseIdentity(request, env);
}

async function getUserId(env: AuthEnv, uid: string): Promise<string | null> {
  const row = await env.DB.prepare(
    "SELECT id FROM users WHERE firebase_uid=? LIMIT 1"
  ).bind(uid).first<{ id: string }>();
  return row?.id ?? null;
}

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  let identity;
  try {
    identity = await requireIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ authenticated: false }, 401);
  if (!identity.emailVerified) return json({ authenticated: false, error: "Verify your email address first" }, 403);

  const userId = await getUserId(env, identity.uid);
  if (!userId) return json({ authenticated: false, error: "Application profile not found" }, 403);

  const workouts = await env.DB.prepare(
    `SELECT id, total_minutes, warmup_minutes, cooldown_minutes, completed_at
     FROM fitness_workouts
     WHERE user_id = ?
     ORDER BY completed_at DESC`
  ).bind(userId).all<{
    id: string;
    total_minutes: number;
    warmup_minutes: number;
    cooldown_minutes: number;
    completed_at: number;
  }>();

  const result = [];
  for (const w of workouts.results) {
    const exercises = await env.DB.prepare(
      `SELECT exercise_id, exercise_name, duration_minutes, phase, step_index
       FROM fitness_workout_exercises
       WHERE workout_id = ?
       ORDER BY step_index`
    ).bind(w.id).all<{
      exercise_id: string;
      exercise_name: string;
      duration_minutes: number;
      phase: string;
      step_index: number;
    }>();

    result.push({
      id: w.id,
      total_minutes: w.total_minutes,
      warmup_minutes: w.warmup_minutes,
      cooldown_minutes: w.cooldown_minutes,
      completed_at: w.completed_at,
      exercises: exercises.results.map(e => ({
        exercise_id: e.exercise_id,
        exercise_name: e.exercise_name,
        duration_minutes: e.duration_minutes,
        phase: e.phase,
        step_index: e.step_index,
      })),
    });
  }

  return json({ workouts: result });
};

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  let identity;
  try {
    identity = await requireIdentity(request, env);
  } catch {
    return json({ error: "Authentication service is not configured" }, 503);
  }
  if (!identity) return json({ authenticated: false }, 401);
  if (!identity.emailVerified) return json({ authenticated: false, error: "Verify your email address first" }, 403);

  const userId = await getUserId(env, identity.uid);
  if (!userId) return json({ authenticated: false, error: "Application profile not found" }, 403);

  let body: {
    total_minutes: number;
    warmup_minutes: number;
    cooldown_minutes: number;
    exercises: Array<{
      exercise_id: string;
      exercise_name: string;
      duration_minutes: number;
      phase: string;
      step_index: number;
    }>;
  };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  if (
    typeof body.total_minutes !== "number" ||
    typeof body.warmup_minutes !== "number" ||
    typeof body.cooldown_minutes !== "number" ||
    !Array.isArray(body.exercises)
  ) {
    return json({ error: "Missing required fields" }, 400);
  }

  const workoutId = randomToken(16);
  const now = Math.floor(Date.now() / 1000);

  try {
    await env.DB.prepare(
      `INSERT INTO fitness_workouts (id, user_id, total_minutes, warmup_minutes, cooldown_minutes, completed_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(workoutId, userId, body.total_minutes, body.warmup_minutes, body.cooldown_minutes, now, now).run();

    for (const ex of body.exercises) {
      const exId = randomToken(12);
      await env.DB.prepare(
        `INSERT INTO fitness_workout_exercises (id, workout_id, exercise_id, exercise_name, duration_minutes, phase, step_index, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(exId, workoutId, ex.exercise_id, ex.exercise_name, ex.duration_minutes, ex.phase, ex.step_index, now).run();
    }
  } catch (e) {
    return json({ error: "Failed to save workout", detail: String(e) }, 500);
  }

  return json({ ok: true, workoutId });
};
