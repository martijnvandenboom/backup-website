import { json, type AuthEnv } from "../../lib/auth";
import { verifiedFirebaseIdentity } from "../../lib/firebase";
import { randomToken, sha256 } from "../../lib/auth";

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
      `SELECT exercise_id, exercise_name, duration_minutes, phase, step_index, status
       FROM fitness_workout_exercises
       WHERE workout_id = ?
       ORDER BY step_index`
    ).bind(w.id).all<{
      exercise_id: string;
      exercise_name: string;
      duration_minutes: number;
      phase: string;
      step_index: number;
      status: string;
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
        status: e.status,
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
      status: string;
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

  if (
    !Number.isInteger(body.total_minutes) || body.total_minutes < 0 ||
    !Number.isInteger(body.warmup_minutes) || body.warmup_minutes < 0 ||
    !Number.isInteger(body.cooldown_minutes) || body.cooldown_minutes < 0 ||
    body.exercises.length > 100 ||
    body.exercises.some((ex, index) =>
      !ex || typeof ex.exercise_id !== "string" || !ex.exercise_id ||
      typeof ex.exercise_name !== "string" || !ex.exercise_name ||
      !Number.isInteger(ex.duration_minutes) || ex.duration_minutes < 0 ||
      !["warmup", "main", "cooldown"].includes(ex.phase) ||
      !["completed", "skipped"].includes(ex.status) ||
      !Number.isInteger(ex.step_index) || ex.step_index !== index
    )
  ) {
    return json({ error: "Invalid workout details" }, 400);
  }

  try {
    // Save the workout and all its exercise rows atomically. A failed child insert
    // must never leave a misleading session header with an empty exercise list.
    const statements = [
      env.DB.prepare(
        `INSERT INTO fitness_workouts (id, user_id, total_minutes, warmup_minutes, cooldown_minutes, completed_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(workoutId, userId, body.total_minutes, body.warmup_minutes, body.cooldown_minutes, now, now),
      ...body.exercises.map(ex => env.DB.prepare(
        `INSERT INTO fitness_workout_exercises (id, workout_id, exercise_id, exercise_name, duration_minutes, phase, step_index, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(randomToken(12), workoutId, ex.exercise_id, ex.exercise_name, ex.duration_minutes, ex.phase, ex.step_index, ex.status, now)),
    ];
    await env.DB.batch(statements);
  } catch (e) {
    console.error("[fitness/workouts] Atomic workout save failed", e);
    return json({ error: "Failed to save workout" }, 500);
  }

  return json({ ok: true, workoutId });
};
