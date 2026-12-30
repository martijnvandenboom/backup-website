import { auth } from "/firebase-auth.js";
import { loginPath, t } from "/i18n.js";
import { createEmailAttempt } from "/email-diagnostics.js";
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const heading = document.querySelector("#action-heading");
const status = document.querySelector("#action-status");
const link = document.querySelector("#action-link");
const form = document.querySelector("#reset-form");
const params = new URLSearchParams(location.search);
const mode = params.get("mode");
const code = params.get("oobCode");

// Remove the one-time action code from the visible address bar immediately.
history.replaceState(null, "", location.pathname);

const showSignIn = () => {
  link.hidden = false;
  link.href = loginPath();
  if (mode !== "verifyEmail") return;

  let secondsRemaining = 5;
  const updateCountdown = () => {
    status.textContent = t("action.confirmed", { seconds: secondsRemaining });
  };
  updateCountdown();

  const countdown = window.setInterval(() => {
    secondsRemaining -= 1;
    if (secondsRemaining <= 0) {
      window.clearInterval(countdown);
      return;
    }
    updateCountdown();
  }, 1000);

  window.setTimeout(() => window.location.assign(link.href), 5000);
};
const fail = (text) => {
  heading.textContent = t("action.unusable");
  status.textContent = text;
};

const actionPurpose = mode === "resetPassword" ? "password_reset" : "email_verification";
const actionAttempt = createEmailAttempt(actionPurpose);
void actionAttempt("action_link_opened", "action_link_opened");

if (!code) {
  fail(t("action.incomplete"));
  void actionAttempt(mode === "resetPassword" ? "reset_code_rejected" : "action_code_rejected", "missing_action_code");
} else if (mode === "verifyEmail" || mode === "verifyAndChangeEmail" || mode === "recoverEmail") {
  try {
    await applyActionCode(auth, code);
    await actionAttempt("action_code_applied", "firebase_action_code_applied");
    heading.textContent = mode === "verifyEmail" ? t("action.verifiedHeading") : t("action.updatedHeading");
    status.textContent = t("action.verified");
    showSignIn();
  } catch (error) {
    await actionAttempt("action_code_rejected", "firebase_action_code_rejected", error);
    fail(t("action.expiredVerify"));
  }
} else if (mode === "resetPassword") {
  try {
    await verifyPasswordResetCode(auth, code);
    await actionAttempt("reset_code_validated", "firebase_reset_code_validated");
    heading.textContent = t("action.choosePassword");
    status.textContent = t("action.enterPassword");
    form.hidden = false;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const password = new FormData(form).get("password");
      if (button) button.disabled = true;
      status.textContent = t("action.updating");
      try {
        await confirmPasswordReset(auth, code, String(password ?? ""));
        await actionAttempt("password_reset_completed", "firebase_password_reset_completed");
        form.hidden = true;
        heading.textContent = t("action.passwordUpdated");
        status.textContent = t("action.passwordSuccess");
        showSignIn();
      } catch (error) {
        await actionAttempt("password_reset_failed", "firebase_password_reset_failed", error);
        status.textContent = t("action.passwordFailed");
      } finally {
        if (button) button.disabled = false;
      }
    });
  } catch (error) {
    await actionAttempt("reset_code_rejected", "firebase_reset_code_rejected", error);
    fail(t("action.expiredReset"));
  }
} else {
  fail(t("action.unsupported"));
}
