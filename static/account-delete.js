import { auth } from "/firebase-auth.js";
import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.querySelector("#delete-account-form");
const passwordField = document.querySelector("#delete-password-field");
const passwordInput = form?.elements.namedItem("password");
const confirmationInput = form?.elements.namedItem("confirmation");
const deleteButton = document.querySelector("#delete-account-button");
const googleButton = document.querySelector("#delete-google-button");
const status = document.querySelector("#delete-account-status");

function showStatus(message) {
  if (status) status.textContent = message;
}

function providerIds(user) {
  return new Set((user.providerData || []).map((provider) => provider.providerId));
}

function friendlyError(error) {
  switch (error?.code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "The password could not be confirmed. Check it and try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in window. Allow popups and try again.";
    case "auth/popup-closed-by-user":
      return "Google confirmation was cancelled.";
    case "auth/requires-recent-login":
      return "Please sign in again, then return to this page and retry.";
    default:
      return "We couldn’t delete your account. Please try again.";
  }
}

async function deleteAccount(provider) {
  const user = auth.currentUser;
  if (!user) {
    window.location.assign("/login/");
    return;
  }
  if (String(confirmationInput?.value || "").trim() !== "DELETE") {
    showStatus("Type DELETE exactly to confirm account removal.");
    confirmationInput?.focus();
    return;
  }

  if (deleteButton) deleteButton.disabled = true;
  if (googleButton) googleButton.disabled = true;
  showStatus("Confirming your identity…");
  let profileRemoved = false;

  try {
    if (provider === "password") {
      const password = String(passwordInput?.value || "");
      if (!user.email || !password) {
        showStatus("Enter your current password to continue.");
        passwordInput?.focus();
        return;
      }
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    } else {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    }

    const token = await user.getIdToken(true);
    let response;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        response = await fetch("/api/auth/account", {
          method: "DELETE",
          headers: { "Authorization": "Bearer " + token, "Accept": "application/json" },
          credentials: "same-origin",
          cache: "no-store",
        });
        if (response.ok || response.status < 500) break;
      } catch {}
      await new Promise((resolve) => window.setTimeout(resolve, 350 * (attempt + 1)));
    }

    if (!response?.ok) {
      let result = {};
      try { result = await response?.json(); } catch {}
      showStatus(typeof result.error === "string"
        ? result.error
        : "We couldn’t remove your account data. Your Firebase sign-in is still intact; please try again.");
      return;
    }

    profileRemoved = true;
    // Remove the Firebase identity only after the site's account data is gone.
    await deleteUser(user);

    showStatus("Your account has been deleted. Returning to vandenboom.icu…");
    window.setTimeout(() => window.location.assign("/"), 900);
  } catch (error) {
    showStatus(profileRemoved
      ? "Your vandenboom.icu profile data was removed, but Firebase could not finish deleting the sign-in. Sign in again and retry account deletion; the cleanup can be safely repeated."
      : friendlyError(error));
  } finally {
    if (deleteButton) deleteButton.disabled = false;
    if (googleButton) googleButton.disabled = false;
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user || !user.emailVerified) {
    if (user) await signOut(auth);
    window.location.replace("/login/");
    return;
  }

  const providers = providerIds(user);
  const hasPassword = providers.has("password");
  const hasGoogle = providers.has("google.com");
  if (passwordField) passwordField.hidden = !hasPassword;
  if (deleteButton) deleteButton.hidden = !hasPassword;
  if (googleButton) googleButton.hidden = !hasGoogle;
  if (!hasPassword && !hasGoogle) {
    showStatus("This sign-in method cannot be confirmed here. Sign out and sign in again before retrying.");
  } else {
    showStatus("");
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  await deleteAccount(passwordField?.hidden ? "google" : "password");
});

googleButton?.addEventListener("click", async () => {
  await deleteAccount("google");
});