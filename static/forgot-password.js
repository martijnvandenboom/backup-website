import { auth } from "/firebase-auth.js";
import { loginPath, t } from "/i18n.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.querySelector("#reset-form");
const message = document.querySelector("#message");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = form.querySelector('button[type="submit"]');
  const email = new FormData(form).get("email");
  if (submit) submit.disabled = true;
  message.textContent = t("reset.sending");
  try {
    await sendPasswordResetEmail(auth, String(email).trim(), { url: new URL(loginPath(), window.location.origin).href });
    message.textContent = t("reset.sent");
  } catch {
    message.textContent = t("reset.failed");
  } finally {
    if (submit) submit.disabled = false;
  }
});
