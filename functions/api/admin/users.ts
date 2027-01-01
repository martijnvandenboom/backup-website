import { json } from "../../lib/auth";
import { firebaseAdminDeleteUser, requireAdmin, type AdminEnv } from "../../lib/admin";

type UserRow={id:string;firebase_uid:string|null;email:string;status:string;role:string;first_name:string|null;last_name:string|null;display_name:string|null;email_verified_at:number|null;created_at:number;updated_at:number;last_login_at:number|null;support_vote:string|null;support_vote_at:number|null};

export const onRequestGet: PagesFunction<AdminEnv> = async ({request,env}) => {
  const access=await requireAdmin(request,env); if(access instanceof Response)return access;
  const url=new URL(request.url), q=(url.searchParams.get("q")??"").trim().slice(0,100), status=url.searchParams.get("status")??"all";
  const page=Math.max(1,Math.min(10000,Number(url.searchParams.get("page")??1)||1)), limit=50, offset=(page-1)*limit;
  try {
    const stats=await env.DB.prepare("SELECT COUNT(*) AS total,SUM(status='active') AS active,SUM(status='pending') AS pending,SUM(status='suspended') AS suspended,SUM(email_verified_at IS NOT NULL) AS verified, SUM(last_login_at IS NULL) AS neverLoggedIn, (SELECT COUNT(*) FROM fitness_votes WHERE vote='yes') AS supportYes, (SELECT COUNT(*) FROM fitness_votes WHERE vote='no') AS supportNo FROM users").first<Record<string,number|null>>();
    const where:string[]=[]; const values:(string|number)[]=[];
    if(["active","pending","suspended"].includes(status)){where.push("status=?");values.push(status);}
    if(q){where.push("(email LIKE ? OR COALESCE(display_name,'') LIKE ? OR COALESCE(first_name,'') LIKE ? OR COALESCE(last_name,'') LIKE ?)");const needle="%"+q+"%";values.push(needle,needle,needle,needle);}
    const clause=where.length?" WHERE "+where.join(" AND "):"";
    const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM users"+clause).bind(...values).first<{total:number}>();
    const result=await env.DB.prepare("SELECT users.id,users.firebase_uid,users.email,users.status,users.role,users.first_name,users.last_name,users.display_name,users.email_verified_at,users.created_at,users.updated_at,users.last_login_at,v.vote AS support_vote,v.updated_at AS support_vote_at FROM users LEFT JOIN fitness_votes v ON v.user_id=users.id"+clause+" ORDER BY users.created_at DESC LIMIT ? OFFSET ?").bind(...values,limit,offset).all<UserRow>();
    return json({stats:stats??{},users:result.results??[],page,limit,total:count?.total??0,deletionAvailable:!!(env.FIREBASE_ADMIN_CLIENT_EMAIL&&env.FIREBASE_ADMIN_PRIVATE_KEY&&env.FIREBASE_PROJECT_ID)});
  } catch { return json({error:"Unable to read user statistics"},503); }
};

export const onRequestPatch: PagesFunction<AdminEnv> = async ({request,env}) => {
  const access=await requireAdmin(request,env); if(access instanceof Response)return access;
  let body:Record<string,unknown>;try{body=await request.json() as Record<string,unknown>}catch{return json({error:"Invalid request"},400)}
  const id=typeof body.id==="string"?body.id:"", status=body.status;
  if(!id||!(status==="active"||status==="suspended"))return json({error:"Choose an account and a valid status"},400);
  const target=await env.DB.prepare("SELECT id,email,role FROM users WHERE id=? LIMIT 1").bind(id).first<{id:string;email:string;role:string}>();
  if(!target)return json({error:"User not found"},404);
  if(target.role==="admin")return json({error:"Administrator accounts cannot be changed here"},403);
  try{
    if(status==="suspended") await env.DB.batch([
      env.DB.prepare("UPDATE users SET status='suspended',updated_at=? WHERE id=?").bind(Math.floor(Date.now()/1000),id),
      env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(Math.floor(Date.now()/1000),id)
    ]);
    else await env.DB.prepare("UPDATE users SET status='active',updated_at=? WHERE id=?").bind(Math.floor(Date.now()/1000),id).run();
    await env.DB.prepare("INSERT INTO audit_events (id,user_id,event_type,metadata) VALUES (?,?,?,?)").bind(crypto.randomUUID(),id,status==="suspended"?"admin.user.suspended":"admin.user.activated",JSON.stringify({admin:access.identity.email})).run();
    return json({ok:true,status});
  }catch{return json({error:"Unable to update account status"},503)}
};

export const onRequestDelete: PagesFunction<AdminEnv> = async ({request,env}) => {
  const access=await requireAdmin(request,env); if(access instanceof Response)return access;
  let body:Record<string,unknown>;try{body=await request.json() as Record<string,unknown>}catch{return json({error:"Invalid request"},400)}
  const id=typeof body.id==="string"?body.id:"";if(!id)return json({error:"Choose a user"},400);
  const target=await env.DB.prepare("SELECT id,email,firebase_uid,role FROM users WHERE id=? LIMIT 1").bind(id).first<{id:string;email:string;firebase_uid:string|null;role:string}>();
  if(!target)return json({error:"User not found"},404);
  if(target.role==="admin" || target.firebase_uid===access.identity.uid)return json({error:"The administrator account cannot be deleted here"},403);
  try{
    if(target.firebase_uid) await firebaseAdminDeleteUser(env,target.firebase_uid);
  }catch{return json({error:"Firebase deletion is not configured or failed. Configure Firebase Admin credentials before deleting accounts."},503)}
  try{
    await env.DB.batch([
      env.DB.prepare("DELETE FROM email_verification_tokens WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM password_reset_tokens WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM passkeys WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM webauthn_challenges WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM audit_events WHERE user_id=?").bind(id),
      env.DB.prepare("DELETE FROM users WHERE id=?").bind(id),
      env.DB.prepare("INSERT INTO audit_events (id,event_type,metadata) VALUES (?,?,?)").bind(crypto.randomUUID(),"admin.user.deleted",JSON.stringify({admin:access.identity.email,email:target.email}))
    ]);
    return json({ok:true});
  }catch{return json({error:"Firebase deletion succeeded, but D1 profile cleanup did not complete. The profile was retained; retry Delete for this same user to safely finish cleanup."},503)}
};
