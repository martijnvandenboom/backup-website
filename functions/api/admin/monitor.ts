import { json } from "../../lib/auth";
import { requireAdmin, type AdminEnv } from "../../lib/admin";

export const onRequestGet: PagesFunction<AdminEnv> = async ({request,env}) => {
  const access=await requireAdmin(request,env);
  if (access instanceof Response) return access;
  const started=Date.now();
  try {
    const [users,sessions,events,limits,snapshot]=await Promise.all([
      env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='suspended' THEN 1 ELSE 0 END) AS suspended, SUM(CASE WHEN email_verified_at IS NOT NULL THEN 1 ELSE 0 END) AS verified FROM users").first<Record<string,number|null>>(),
      env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN revoked_at IS NULL AND expires_at>? THEN 1 ELSE 0 END) AS live, SUM(CASE WHEN revoked_at IS NOT NULL THEN 1 ELSE 0 END) AS revoked FROM sessions").bind(Math.floor(Date.now()/1000)).first<Record<string,number|null>>(),
      env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) AS last24h FROM audit_events").bind(Math.floor(Date.now()/1000)-86400).first<Record<string,number|null>>(),
      env.DB.prepare("SELECT COUNT(*) AS buckets FROM auth_rate_limits").first<{buckets:number}>(),
      env.DB.prepare("SELECT COUNT(*) AS sample FROM users").run()
    ]);
    const cf=(request as Request & {cf?:{colo?:string;country?:string;region?:string;city?:string;timezone?:string}}).cf;
    const snapshotMeta=snapshot.meta as {size_after?:number;rows_read?:number;duration?:number}|undefined;
    const d1Bytes=snapshotMeta?.size_after ?? null;
    const d1Limit=10*1024*1024*1024;
    return json({
      generatedAt:new Date().toISOString(),
      runtime:{platform:"Cloudflare Pages Functions / Workers runtime",requestMs:Date.now()-started,colo:cf?.colo??null,country:cf?.country??null,region:cf?.region??null,city:cf?.city??null,timezone:cf?.timezone??null},
      d1:{bytesUsed:d1Bytes,maximumBytes:d1Limit,bytesRemaining:d1Bytes===null?null:Math.max(0,d1Limit-d1Bytes),rowsRead:snapshotMeta?.rows_read??null,queryDurationMs:snapshotMeta?.duration??null,measurement:"D1 query metadata size_after; per-database 10 GB ceiling"},
      application:{users:users??{},sessions:sessions??{},auditEvents:events??{},rateLimitBuckets:limits?.buckets??0},
      unavailable:["Host free disk space, CPU, and memory are not exposed by Cloudflare Pages Functions. Use Cloudflare account analytics for account-wide traffic and billing." ]
    });
  } catch {
    return json({error:"Unable to read monitoring metrics"},503);
  }
};
