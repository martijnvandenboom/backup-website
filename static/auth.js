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
const show = (text) => { if (message) message.textContent = text; };

function authError(error) {
  switch (error?.code) {
    case "auth/email-already-in-use":
      return "An account already exists for that email. Sign in or reset its password.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email or password is incorrect.";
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
    try { await sendEmailVerification(user); } catch {}
    try { await syncProfile(user); } catch {}
    await signOut(auth);
    show("Verify your email using the Firebase link we sent, then sign in again.");
    return;
  }
  const profile = await syncProfile(user);
  if (profile.status !== "active") {
    await signOut(auth);
    show("Your application profile is not active.");
    return;
  }
  location.assign("/account/");
}

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show("Creating account…");
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      String(values.get("email") ?? "").trim(),
      String(values.get("password") ?? "")
    );
    await sendEmailVerification(credential.user);
    await syncProfile(credential.user);
    await signOut(auth);
    show("Account created. Open the Firebase verification email, then sign in.");
  } catch (error) {
    show(authError(error));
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
    show(error instanceof Error && error.message.startsWith("Verify") ? error.message : authError(error));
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
    show(error instanceof Error && !error.message.includes("Firebase") ? error.message : authError(error));
  } finally {
    button.disabled = false;
  }
});
