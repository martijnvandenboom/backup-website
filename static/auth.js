import { auth } from "/firebase-auth.js";
import { homePath, loginPath, t } from "/i18n.js";
import { createEmailAttempt } from "/email-diagnostics.js";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const message = document.querySelector("#message");
const resendLink = document.querySelector("#show-resend-verification");
const resendForm = document.querySelector("#resend-verification-form");
const resendStatus = document.querySelector("#resend-verification-status");
const resendButton = document.querySelector("#resend-verification-button");
const show = (text, isError = false) => {
  if (!message) return;
  message.textContent = text;
  message.classList.toggle("auth-error-message", isError);
};

function authError(error) {
  switch (error?.code) {
    case "auth/email-already-in-use":
      return t("login.emailTaken");
    case "auth/invalid-email":
      return t("login.invalidEmail");
    case "auth/user-not-found":
      return t("login.notRegistered");
    case "auth/wrong-password":
      return t("login.wrongPassword");
    case "auth/invalid-credential":
      return t("login.invalidCredential");
    case "auth/weak-password":
      return t("login.weakPassword");
    case "auth/too-many-requests":
      return t("login.tooMany");
    case "auth/popup-blocked":
      return t("login.popupBlocked");
    default:
      return t("login.genericError");
  }
}

async function syncProfile(user) {
  const token = await user.getIdToken();
  const response = await fetch("/api/auth/profile", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Accept": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
  });
  let result = {};
  try { result = await response.json(); } catch {}
  if (!response.ok) throw new Error("profile-unavailable");
  return result;
}

async function finishSignIn(user) {
  if (!user.emailVerified) {
    let verificationSent = false;
    const emailAttempt = createEmailAttempt("email_verification");
    await emailAttempt("request_started", "firebase_verification_request_started");
    try {
      await sendEmailVerification(user, { url: new URL(loginPath(), window.location.origin).href });
      verificationSent = true;
      await emailAttempt("firebase_sdk_resolved", "accepted_by_firebase_sdk");
    } catch (error) {
      await emailAttempt("firebase_sdk_rejected", "firebase_sdk_rejected", error);
    }
    try { await syncProfile(user); } catch {}
    show(verificationSent
      ? t("login.verificationSent")
      : t("login.verificationFailed"), true);
    if (message) {
      const deleteLink = document.createElement("a");
      deleteLink.href = "/account/delete/";
      deleteLink.textContent = t("login.deleteAccount");
      message.append(" ", deleteLink);
    }
    return;
  }
  const profile = await syncProfile(user);
  if (profile.status !== "active") {
    await signOut(auth);
    show(t("login.inactive"), true);
    return;
  }
  location.assign(homePath());
}

function showRegistrationComplete(email, verificationSent) {
  if (message) {
    message.textContent = "";
    message.hidden = true;
  }
  const form = document.querySelector("#register-form");
  if (form) form.hidden = true;
  document.querySelector("#register-intro").hidden = true;
  document.querySelector("#register-separator").hidden = true;
  document.querySelector("#google-signin-button").hidden = true;
  document.querySelector("#register-footer").hidden = true;

  const heading = document.querySelector("#register-heading");
  if (heading) heading.textContent = t("register.checkInbox");
  const emailTarget = document.querySelector("#registration-email");
  if (emailTarget) emailTarget.textContent = email;
  const statusTarget = document.querySelector("#registration-status");
  if (statusTarget) {
    statusTarget.textContent = verificationSent
      ? t("register.emailRequestSent")
      : t("register.emailRequestFailed");
  }
  document.querySelector("#registration-success").hidden = false;
  if (resendForm) resendForm.hidden = true;
  if (resendStatus) {
    resendStatus.textContent = "";
    resendStatus.classList.remove("auth-error-message");
  }
}

resendLink?.addEventListener("click", (event) => {
  event.preventDefault();
  if (resendForm) resendForm.hidden = false;
  if (resendStatus) resendStatus.textContent = "";
  resendForm?.elements.namedItem("password")?.focus();
});

resendForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = new FormData(resendForm);
  const password = String(values.get("password") || "");
  const email = document.querySelector("#registration-email")?.textContent?.trim() || "";
  if (!email || !password) return;

  if (resendButton) resendButton.disabled = true;
  if (resendStatus) {
    resendStatus.textContent = t("register.resending");
    resendStatus.classList.remove("auth-error-message");
  }

  let resendUser = null;
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    resendUser = credential.user;
    if (resendUser.emailVerified) {
      resendStatus.textContent = t("register.alreadyVerified");
      return;
    }

    const emailAttempt = createEmailAttempt("email_verification");
    await emailAttempt("request_started", "firebase_verification_request_started");
    try {
      await sendEmailVerification(resendUser, { url: new URL("/login/", window.location.origin).href });
      await emailAttempt("firebase_sdk_resolved", "accepted_by_firebase_sdk");
      resendStatus.textContent = t("register.resent");
    } catch (error) {
      await emailAttempt("firebase_sdk_rejected", "firebase_sdk_rejected", error);
      throw error;
    }
  } catch (error) {
    if (resendStatus) {
      resendStatus.textContent = authError(error);
      resendStatus.classList.add("auth-error-message");
    }
  } finally {
    if (resendUser && auth.currentUser?.uid === resendUser.uid) {
      try { await signOut(auth); } catch {}
    }
    resendForm.reset();
    if (resendButton) resendButton.disabled = false;
  }
});

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const email = String(values.get("email") ?? "").trim();
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show(t("register.creating"));

  let createdUser = null;
  let verificationSent = false;
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      String(values.get("password") ?? "")
    );
    createdUser = credential.user;
    form.reset();

    const emailAttempt = createEmailAttempt("email_verification");
    await emailAttempt("request_started", "firebase_verification_request_started");
    try {
      await sendEmailVerification(createdUser, { url: new URL("/login/", window.location.origin).href });
      verificationSent = true;
      await emailAttempt("firebase_sdk_resolved", "accepted_by_firebase_sdk");
    } catch (error) {
      await emailAttempt("firebase_sdk_rejected", "firebase_sdk_rejected", error);
    }
    try {
      await syncProfile(createdUser);
    } catch {
      await signOut(auth);
      show(t("register.profileSyncFailed"), true);
      return;
    }
    await signOut(auth);
    showRegistrationComplete(email, verificationSent);
  } catch (error) {
    if (createdUser) {
      try { await signOut(auth); } catch {}
      showRegistrationComplete(email, verificationSent);
    } else {
      show(authError(error));
    }
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#login-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show(t("login.signingIn"));
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      String(values.get("email") ?? "").trim(),
      String(values.get("password") ?? "")
    );
    await finishSignIn(credential.user);
  } catch (error) {
    show(authError(error), true);
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#google-signin-button")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  show(t("login.openingGoogle"));
  try {
    const credential = await signInWithPopup(auth, new GoogleAuthProvider());
    await finishSignIn(credential.user);
  } catch (error) {
    show(authError(error), true);
  } finally {
    button.disabled = false;
  }
});
