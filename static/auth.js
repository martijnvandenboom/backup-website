import { auth } from "/firebase-auth.js";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const message = document.querySelector("#message");
const show = (text, isError = false) => {
  if (!message) return;
  message.textContent = text;
  message.classList.toggle("auth-error-message", isError);
};

function authError(error) {
  switch (error?.code) {
    case "auth/email-already-in-use":
      return "An account already exists for that email. Sign in or reset its password.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/user-not-found":
      return "You’re not registered yet. Create an account to get started.";
    case "auth/wrong-password":
      return "That password doesn’t match this account. Check it and try again.";
    case "auth/invalid-credential":
      return "We couldn’t sign you in with these details. If you haven’t registered yet, create an account; otherwise try again with your account details.";
    case "auth/weak-password":
      return "Choose a stronger password.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a little and try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in window. Allow popups and try again.";
    default:
      return "Unable to complete sign-in right now. Please try again.";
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
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Unable to load your application profile.");
  return result;
}

async function finishSignIn(user) {
  if (!user.emailVerified) {
    let verificationSent = false;
    try {
      await sendEmailVerification(user, { url: "https://vandenboom.icu/login/" });
      verificationSent = true;
    } catch {}
    try { await syncProfile(user); } catch {}
    show(verificationSent
      ? "Firebase accepted a verification email request. Check your inbox and spam folder. You can delete this pending account if you no longer want to use it."
      : "Your email is not verified yet, and Firebase couldn’t send a verification email. You can retry later or delete this pending account.", true);
    if (message) {
      const deleteLink = document.createElement("a");
      deleteLink.href = "/account/delete/";
      deleteLink.textContent = "Delete account";
      message.append(" ", deleteLink);
    }
    return;
  }
  const profile = await syncProfile(user);
  if (profile.status !== "active") {
    await signOut(auth);
    show("Your application profile is not active.", true);
    return;
  }
  location.assign("/");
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
  if (heading) heading.textContent = "Check your inbox";
  const emailTarget = document.querySelector("#registration-email");
  if (emailTarget) emailTarget.textContent = email;
  const statusTarget = document.querySelector("#registration-status");
  if (statusTarget) {
    statusTarget.textContent = verificationSent
      ? "Firebase accepted a request to send a verification email to this address. This confirms the request, not delivery. Look for a message from noreply@vandenboom-icu.firebaseapp.com in your inbox or junk folder. If it does not arrive, continue to sign in with this email and password; Firebase will try to send another verification email."
      : "Your Firebase account was created, but Firebase could not confirm the verification email request. Continue to sign in with this email and password to try requesting verification again.";
  }
  document.querySelector("#registration-success").hidden = false;
}

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const email = String(values.get("email") ?? "").trim();
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show("Creating your account…");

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

    try {
      await sendEmailVerification(createdUser, { url: "https://vandenboom.icu/login/" });
      verificationSent = true;
    } catch {}
    try {
      await syncProfile(createdUser);
    } catch {}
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
  show("Signing in…");
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      String(values.get("email") ?? "").trim(),
      String(values.get("password") ?? "")
    );
    await finishSignIn(credential.user);
  } catch (error) {
    show(error instanceof Error && error.message.startsWith("Verify") ? error.message : authError(error), true);
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#google-signin-button")?.addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  show("Opening Google sign-in…");
  try {
    const credential = await signInWithPopup(auth, new GoogleAuthProvider());
    await finishSignIn(credential.user);
  } catch (error) {
    show(error instanceof Error && !error.message.includes("Firebase") ? error.message : authError(error), true);
  } finally {
    button.disabled = false;
  }
});
