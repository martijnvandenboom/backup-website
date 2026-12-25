import { auth } from "/firebase-auth.js";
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
  if (mode !== "verifyEmail") return;

  let secondsRemaining = 5;
  const updateCountdown = () => {
    status.textContent = `Your email address is confirmed. Redirecting to sign in in ${secondsRemaining} seconds.`;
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
  heading.textContent = "This link can’t be used";
  status.textContent = text;
};

if (!code) {
  fail("This account link is incomplete. Request a new email from vandenboom.icu.");
} else if (mode === "verifyEmail" || mode === "verifyAndChangeEmail" || mode === "recoverEmail") {
  try {
    await applyActionCode(auth, code);
    heading.textContent = mode === "verifyEmail"
      ? "Email address confirmed"
      : mode === "recoverEmail" ? "Email address restored" : "Email address updated";
    status.textContent = "Your email address has been confirmed. You can now sign in to vandenboom.icu.";
    showSignIn();
  } catch {
    fail("This verification link may have expired or already been used. Sign in to vandenboom.icu to request another email.");
  }
} else if (mode === "resetPassword") {
  try {
    await verifyPasswordResetCode(auth, code);
    heading.textContent = "Choose a new password";
    status.textContent = "Enter a new password for your vandenboom.icu account.";
    form.hidden = false;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const password = new FormData(form).get("password");
      if (button) button.disabled = true;
      status.textContent = "Updating your password…";
      try {
        await confirmPasswordReset(auth, code, String(password ?? ""));
        form.hidden = true;
        heading.textContent = "Password updated";
        status.textContent = "Your password has been updated. You can now sign in to vandenboom.icu.";
        showSignIn();
      } catch {
        status.textContent = "We couldn’t update your password. Choose a new password and try again.";
      } finally {
        if (button) button.disabled = false;
      }
    });
  } catch {
    fail("This password reset link may have expired or already been used. Request a new reset email from vandenboom.icu.");
  }
} else {
  fail("This account link isn’t supported. Request a new email from vandenboom.icu.");
}
