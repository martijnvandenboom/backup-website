const ALLOWED_PURPOSES = new Set(["email_verification", "password_reset"]);
const ALLOWED_STAGES = new Set([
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

export function createEmailAttempt(purpose) {
  if (!ALLOWED_PURPOSES.has(purpose)) throw new Error("Unsupported email diagnostic purpose");
  const requestId = crypto.randomUUID();
  const startedAt = performance.now();

  return async function record(stage, outcome, error = null) {
    if (!ALLOWED_STAGES.has(stage)) return;
    const event = {
      requestId,
      purpose,
      stage,
      outcome: outcome || stage,
      errorCode: typeof error?.code === "string" && /^auth\/[a-z0-9-]+$/.test(error.code)
        ? error.code
        : null,
      elapsedMs: Math.max(0, Math.round(performance.now() - startedAt)),
      clientTimestamp: new Date().toISOString(),
    };

    // Browser console is useful during live testing; no recipient address or credentials are logged.
    const logMethod = stage.endsWith("rejected") || stage.endsWith("failed") ? "warn" : "info";
    console[logMethod]("[email-diagnostic]", event);

    try {
      const response = await fetch("/api/diagnostics/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify(event),
      });
      if (!response.ok) console.warn("[email-diagnostic] Persistent log write failed", {
        requestId,
        status: response.status,
      });
    } catch (writeError) {
      console.warn("[email-diagnostic] Persistent log endpoint unavailable", {
        requestId,
        name: writeError?.name || "Error",
      });
    }
  };
}
