import { json } from "../../lib/auth";
import { requireAdmin, type AdminEnv } from "../../lib/admin";

type EventRow = { id: string; created_at: number; metadata: string | null };

export const onRequestGet: PagesFunction<AdminEnv> = async ({ request, env }) => {
  const access = await requireAdmin(request, env);
  if (access instanceof Response) return access;

  const url = new URL(request.url);
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit") || 50) || 50));

  try {
    const result = await env.DB.prepare(
      "SELECT id,created_at,metadata FROM audit_events WHERE event_type='email.lifecycle' ORDER BY created_at DESC LIMIT ?"
    ).bind(limit).all<EventRow>();

    const events = (result.results || []).map((row) => {
      let metadata: Record<string, unknown> = {};
      try { metadata = JSON.parse(row.metadata || "{}") as Record<string, unknown>; } catch {}
      return { id: row.id, createdAt: row.created_at, ...metadata };
    });

    return json({ events, count: events.length, limit });
  } catch {
    return json({ error: "Unable to read email diagnostic events" }, 503);
  }
};
