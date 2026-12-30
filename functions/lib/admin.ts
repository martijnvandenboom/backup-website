import { SignJWT, importPKCS8 } from "jose";
import { json, type AuthEnv } from "./auth";
import { verifiedFirebaseIdentity } from "./firebase";

export type AdminEnv = AuthEnv & { FIREBASE_ADMIN_CLIENT_EMAIL?: string; FIREBASE_ADMIN_PRIVATE_KEY?: string };

export async function requireAdmin(request: Request, env: AdminEnv): Promise<{ identity: {uid:string;email:string;emailVerified:boolean;authTime:number} } | Response> {
  const origin=request.headers.get("Origin");
  if (request.method !== "GET" && (!origin || origin !== new URL(request.url).origin)) return json({error:"Invalid request origin"},403);
  let identity;
  try { identity=await verifiedFirebaseIdentity(request,env); } catch { return json({error:"Authentication service is not configured"},503); }
  if (!identity) return json({error:"Authentication required"},401);
  if (!identity.emailVerified) return json({error:"Verify your email address first"},403);
  const profile = await env.DB.prepare(
    "SELECT role,status FROM users WHERE firebase_uid=? LIMIT 1"
  ).bind(identity.uid).first<{role:string;status:string}>();
  if (!profile || profile.role !== "admin" || profile.status !== "active") {
    return json({error:"Administrator access required"},403);
  }
  return {identity};
}

export async function firebaseAdminDeleteUser(env: AdminEnv, uid: string): Promise<void> {
  const email=env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const pem=env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g,"\n");
  const project=env.FIREBASE_PROJECT_ID;
  if (!email || !pem || !project) throw new Error("Firebase Admin credentials are not configured");
  const key=await importPKCS8(pem,"RS256");
  const now=Math.floor(Date.now()/1000);
  const assertion=await new SignJWT({scope:"https://www.googleapis.com/auth/identitytoolkit"})
    .setProtectedHeader({alg:"RS256",typ:"JWT"}).setIssuer(email).setSubject(email)
    .setAudience("https://oauth2.googleapis.com/token").setIssuedAt(now).setExpirationTime(now+3600).sign(key);
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  if (!tokenResponse.ok) throw new Error("Firebase Admin token request failed");
  const tokenData=await tokenResponse.json() as {access_token?:string};
  if (!tokenData.access_token) throw new Error("Firebase Admin token is missing");
  const response=await fetch("https://identitytoolkit.googleapis.com/v1/projects/"+encodeURIComponent(project)+"/accounts:delete",{method:"POST",headers:{"Authorization":"Bearer "+tokenData.access_token,"Content-Type":"application/json"},body:JSON.stringify({localId:uid})});
  if (!response.ok) { const errorBody=await response.json().catch(()=>({})) as {error?:{message?:string}}; if (!/USER_NOT_FOUND|user not found/i.test(errorBody.error?.message??"")) throw new Error("Firebase user deletion failed"); }
}
