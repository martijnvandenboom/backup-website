import { auth } from "/firebase-auth.js";
import { loginPath, t } from "/i18n.js";
import { createEmailAttempt } from "/email-diagnostics.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.querySelector("#reset-form");
const message = document.querySelector("#message");

function resetErrorMessage(error) {
  switch (error?.code) {
    case "auth/unauthorized-domain":
      return t("reset.unauthorizedDomain");
    case "auth/operation-not-allowed":
      return t("reset.providerDisabled");
    case "auth/too-many-requests":
      return t("reset.tooMany");
    case "auth/network-request-failed":
      return t("reset.networkFailed");
    case "auth/invalid-email":
      return t("reset.invalidEmail");
    default:
      return t("reset.failed");
  }
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = form.querySelector('button[type="submit"]');
  const email = String(new FormData(form).get("email") || "").trim();
  if (!email || !message) return;

  if (submit) submit.disabled = true;
  message.textContent = t("reset.sending");

  const emailAttempt = createEmailAttempt("password_reset");
  await emailAttempt("request_started", "firebase_password_reset_request_started");
  try {
    await sendPasswordResetEmail(
      auth,
      email,
      { url: new URL(loginPath(), window.location.origin).href }
    );
    await emailAttempt("firebase_sdk_resolved", "accepted_by_firebase_sdk");
    message.textContent = t("reset.sent");
  } catch (error) {
    await emailAttempt("firebase_sdk_rejected", "firebase_sdk_rejected", error);
    message.textContent = resetErrorMessage(error);
  } finally {
    if (submit) submit.disabled = false;
  }
});
