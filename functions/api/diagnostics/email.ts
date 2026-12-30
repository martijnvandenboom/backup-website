import { checkRateLimit, json, requestIsSameOrigin, type AuthEnv } from "../../lib/auth";

const PURPOSES = new Set(["email_verification", "password_reset"]);
const STAGES = new Set([
  "request_started",
  "firebase_sdk_resolved",
  "firebase_sdk_rejected",
  "action_link_opened",
  "action_code_applied",
  "action_code_rejected",
  "reset_code_validated",
  "reset_code_rejected",
  "password_reset_completed",
  "password_reset_failed",
]);

type EmailDiagnostic = {
  requestId?: unknown;
  purpose?: unknown;
  stage?: unknown;
  outcome?: unknown;
  errorCode?: unknown;
  elapsedMs?: unknown;
  clientTimestamp?: unknown;
};

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (!requestIsSameOrigin(request, env)) return json({ error: "Invalid request origin" }, 403);
  if (!(await checkRateLimit(request, env, "email-diagnostics", 30, 60))) {
    return json({ error: "Too many diagnostic events" }, 429);
  }

  let body: EmailDiagnostic;
  try {
    body = await request.json() as EmailDiagnostic;
  } catch {
    return json({ error: "Invalid diagnostic event" }, 400);
  }

  const requestId = typeof body.requestId === "string" && /^[0-9a-f-]{36}$/i.test(body.requestId)
    ? body.requestId
    : null;
  const purpose = typeof body.purpose === "string" && PURPOSES.has(body.purpose) ? body.purpose : null;
  const stage = typeof body.stage === "string" && STAGES.has(body.stage) ? body.stage : null;
  const outcome = typeof body.outcome === "string" ? body.outcome.slice(0, 64) : null;
  const errorCode = typeof body.errorCode === "string" && /^auth\/[a-z0-9-]{1,80}$/.test(body.errorCode)
    ? body.errorCode
    : null;
  const elapsedMs = typeof body.elapsedMs === "number" && Number.isInteger(body.elapsedMs)
    ? Math.max(0, Math.min(body.elapsedMs, 600000))
    : null;
  const clientTimestamp = typeof body.clientTimestamp === "string" &&
    !Number.isNaN(Date.parse(body.clientTimestamp))
    ? body.clientTimestamp.slice(0, 40)
    : null;

  if (!requestId || !purpose || !stage || !outcome) {
    return json({ error: "Diagnostic event fields are invalid" }, 400);
  }

  const metadata = JSON.stringify({
    requestId,
    purpose,
    stage,
    outcome,
    errorCode,
    elapsedMs,
    clientTimestamp,
    host: new URL(request.url).hostname,
    source: "firebase-web-sdk-client",
  });

  try {
    await env.DB.prepare(
      "INSERT INTO audit_events (id,event_type,metadata) VALUES (?,?,?)"
    ).bind(crypto.randomUUID(), "email.lifecycle", metadata).run();
    return json({ ok: true }, 202);
  } catch {
    console.error("[email-diagnostics] Failed to persist event", { requestId, purpose, stage });
    return json({ error: "Unable to persist diagnostic event" }, 503);
  }
};
