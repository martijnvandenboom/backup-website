import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { getSessionUser, json, sha256, type AuthEnv, createSession } from "../../../lib/auth";

type PasskeyRow = { credential_id: string; public_key: ArrayBuffer; counter: number; transports: string | null; user_id: string; email: string; status: string; email_verified_at: number | null };

function rp(request: Request, env: AuthEnv) {
  const origin = env.AUTH_ORIGIN ?? new URL(request.url).origin;
  return { origin, rpID: env.AUTH_RP_ID ?? new URL(origin).hostname, rpName: env.AUTH_RP_NAME ?? "vandenboom.icu" };
}

async function saveChallenge(env: AuthEnv, challenge: string, userId: string, ceremony: "registration" | "authentication") {
  const now = Math.floor(Date.now()/1000);
  await env.DB.prepare("DELETE FROM webauthn_challenges WHERE expires_at<? OR consumed_at IS NOT NULL").bind(now).run();
  await env.DB.prepare("INSERT INTO webauthn_challenges (id,challenge_hash,challenge,user_id,ceremony,expires_at) VALUES (?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),await sha256(challenge),challenge,userId,ceremony,now+300).run();
}

async function takeChallenge(env: AuthEnv, challenge: string, userId: string, ceremony: "registration" | "authentication") {
  const now = Math.floor(Date.now()/1000);
  const hash = await sha256(challenge);
  const row = await env.DB.prepare("SELECT id FROM webauthn_challenges WHERE challenge_hash=? AND user_id=? AND ceremony=? AND consumed_at IS NULL AND expires_at>? LIMIT 1")
    .bind(hash,userId,ceremony,now).first<{id:string}>();
  if (!row) return false;
  const result = await env.DB.prepare("UPDATE webauthn_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL")
    .bind(now,row.id).run();
  return result.meta.changes === 1;
}

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const url = new URL(request.url);
  const action = url.searchParams.get("action");
  const config = rp(request,env);
  if (action === "registration-options") {
    const user = await getSessionUser(request,env);
    if (!user) return json({error:"Authentication required"},401);
    const existing = await env.DB.prepare("SELECT credential_id,transports FROM passkeys WHERE user_id=?").bind(user.id).all<{credential_id:string;transports:string|null}>();
    const options = await generateRegistrationOptions({
      rpName:config.rpName, rpID:config.rpID, userName:user.email,
      userID:new TextEncoder().encode(user.id), attestationType:"none",
      authenticatorSelection:{residentKey:"preferred",userVerification:"preferred"},
      excludeCredentials:existing.results.map(p=>({id:p.credential_id,transports:p.transports ? JSON.parse(p.transports) : undefined}))
    });
    await saveChallenge(env,options.challenge,user.id,"registration");
    return json(options);
  }
  if (action === "authentication-options") {
    let body: {email?:unknown};
    try { body = await request.json(); } catch { return json({error:"Invalid request"},400); }
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const user = await env.DB.prepare("SELECT id,email FROM users WHERE email=? AND status='active' AND email_verified_at IS NOT NULL").bind(email).first<{id:string;email:string}>();
    if (!user) return json({error:"Passkey sign-in is unavailable for this account."},404);
    const rows = await env.DB.prepare("SELECT credential_id,transports FROM passkeys WHERE user_id=?").bind(user.id).all<{credential_id:string;transports:string|null}>();
    if (!rows.results.length) return json({error:"No passkeys are registered for this account."},404);
    const options = await generateAuthenticationOptions({
      rpID:config.rpID,userVerification:"preferred",
      allowCredentials:rows.results.map(p=>({id:p.credential_id,transports:p.transports ? JSON.parse(p.transports) : undefined}))
    });
    await saveChallenge(env,options.challenge,user.id,"authentication");
    return json(options);
  }
  return json({error:"Unknown passkey action"},404);
};

export const onRequestPost: PagesFunction<AuthEnv> = async ({ request, env }) => {
  if (request.headers.get("Origin") !== (env.AUTH_ORIGIN ?? new URL(request.url).origin)) return json({error:"Invalid request origin"},403);
  const url = new URL(request.url);
  const action = url.searchParams.get("action");
  const config = rp(request,env);
  let body: any;
  try { body = await request.json(); } catch { return json({error:"Invalid request"},400); }

  if (action === "registration-verify") {
    const user = await getSessionUser(request,env);
    if (!user) return json({error:"Authentication required"},401);
    const challenge = body?.response?.response?.clientDataJSON ? undefined : undefined;
    const clientData = body?.response?.response?.clientDataJSON;
    if (typeof clientData !== "string") return json({error:"Invalid passkey response"},400);
    const decoded = Uint8Array.from(atob(clientData.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    const clientJSON = JSON.parse(new TextDecoder().decode(decoded));
    if (typeof clientJSON.challenge !== "string" || !(await takeChallenge(env,clientJSON.challenge,user.id,"registration"))) return json({error:"Challenge expired or already used"},400);
    const verification = await verifyRegistrationResponse({response:body.response,expectedChallenge:clientJSON.challenge,expectedOrigin:config.origin,expectedRPID:config.rpID});
    if (!verification.verified || !verification.registrationInfo) return json({error:"Passkey verification failed"},400);
    const info = verification.registrationInfo;
    const credential = info.credential;
    await env.DB.prepare("INSERT INTO passkeys (id,user_id,credential_id,public_key,counter,transports,device_type,backed_up,name) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),user.id,credential.id,credential.publicKey,credential.counter,JSON.stringify(credential.transports ?? []),info.credentialDeviceType,info.credentialBackedUp,typeof body.name==="string" ? body.name.slice(0,80) : "Passkey").run();
    return json({ok:true,message:"Passkey registered."});
  }

  if (action === "authentication-verify") {
    const clientData = body?.response?.response?.clientDataJSON;
    if (typeof clientData !== "string") return json({error:"Invalid passkey response"},400);
    const decoded = Uint8Array.from(atob(clientData.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    const clientJSON = JSON.parse(new TextDecoder().decode(decoded));
    const challengeHash = typeof clientJSON.challenge==="string" ? await sha256(clientJSON.challenge) : "";
    const challengeRow = await env.DB.prepare("SELECT user_id FROM webauthn_challenges WHERE challenge_hash=? AND ceremony='authentication' AND consumed_at IS NULL AND expires_at>? LIMIT 1")
      .bind(challengeHash,Math.floor(Date.now()/1000)).first<{user_id:string}>();
    if (!challengeRow?.user_id || !(await takeChallenge(env,clientJSON.challenge,challengeRow.user_id,"authentication"))) return json({error:"Challenge expired or already used"},400);
    const passkey = await env.DB.prepare("SELECT p.credential_id,p.public_key,p.counter,p.transports,p.user_id,u.email,u.status,u.email_verified_at FROM passkeys p JOIN users u ON u.id=p.user_id WHERE p.credential_id=? AND p.user_id=? LIMIT 1")
      .bind(body.response.id,challengeRow.user_id).first<PasskeyRow>();
    if (!passkey || passkey.status!=="active" || !passkey.email_verified_at) return json({error:"Passkey not found"},401);
    const publicKey = new Uint8Array(passkey.public_key);
    const transports = passkey.transports ? JSON.parse(passkey.transports) : [];
    const verification = await verifyAuthenticationResponse({
      response:body.response,expectedChallenge:clientJSON.challenge,expectedOrigin:config.origin,expectedRPID:config.rpID,
      credential:{id:passkey.credential_id,publicKey,counter:passkey.counter,transports}
    });
    if (!verification.verified) return json({error:"Passkey authentication failed"},401);
    await env.DB.prepare("UPDATE passkeys SET counter=?,last_used_at=? WHERE credential_id=?")
      .bind(verification.authenticationInfo.newCounter,Math.floor(Date.now()/1000),passkey.credential_id).run();
    await env.DB.prepare("UPDATE users SET last_login_at=?,updated_at=? WHERE id=?")
      .bind(Math.floor(Date.now()/1000),Math.floor(Date.now()/1000),passkey.user_id).run();
    return createSession(request,env,passkey.user_id);
  }
  return json({error:"Unknown passkey action"},404);
};
