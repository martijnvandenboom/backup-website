import { json, type AuthEnv } from "../../lib/auth";

// Account deletion is now a two-phase operation. Keep this route closed so
// older clients cannot invoke the unsafe delete-profile-before-Firebase flow.
export const onRequestDelete: PagesFunction<AuthEnv> = async () =>
  json({ error: "This account deletion endpoint has been retired. Reload the page and try again." }, 410);
