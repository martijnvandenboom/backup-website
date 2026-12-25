import { getSessionUser, json, type AuthEnv } from "../../lib/auth";

export const onRequestGet: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const user = await getSessionUser(request,env);
  if (!user) return json({ authenticated: false },401);
  const profile = await env.DB.prepare("SELECT first_name,last_name,display_name,phone,country,address,birth_date FROM users WHERE id=?")
    .bind(user.id).first();
  return json({ authenticated: true, user: { ...user, profile } });
};
