import { auth } from "/firebase-auth.js";
import { homePath, t } from "/i18n.js";
import {
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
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
      return t("delete.wrongPassword");
    case "auth/popup-blocked":
      return t("delete.popupBlocked");
    case "auth/popup-closed-by-user":
      return t("delete.popupCancelled");
    case "auth/requires-recent-login":
      return t("delete.recentLogin");
    default:
      return t("delete.genericError");
  }
}

async function deleteAccount(provider) {
  const user = auth.currentUser;
  if (!user) {
    window.location.assign("/login/");
    return;
  }
  if (String(confirmationInput?.value || "").trim() !== "DELETE") {
    showStatus(t("delete.typeConfirm"));
    confirmationInput?.focus();
    return;
  }

  if (deleteButton) deleteButton.disabled = true;
  if (googleButton) googleButton.disabled = true;
  showStatus(t("delete.confirming"));
  let firebaseDeleted = false;
  let deletionFinalized = false;

  try {
    if (provider === "password") {
      const password = String(passwordInput?.value || "");
      if (!user.email || !password) {
        showStatus(t("delete.enterPassword"));
        passwordInput?.focus();
        return;
      }
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    } else {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    }

    const idToken = await user.getIdToken(true);
    const prepareResponse = await fetch("/api/auth/account/prepare-delete", {
      method: "POST",
      headers: { "Authorization": "Bearer " + idToken, "Accept": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!prepareResponse.ok) {
      showStatus(t("delete.dataFailed"));
      return;
    }
    const prepared = await prepareResponse.json();
    const deletionIntent = prepared?.deletionIntent;
    if (typeof deletionIntent !== "string" || !/^[a-f0-9]{64}$/.test(deletionIntent)) {
      showStatus(t("delete.dataFailed"));
      return;
    }

    sessionStorage.setItem("vdb_pending_account_deletion", deletionIntent);
    await deleteUser(user);
    firebaseDeleted = true;

    const finalized = await finalizePendingDeletion();
    deletionFinalized = finalized;
    if (!finalized) {
      showStatus(t("delete.finalizePending"));
      return;
    }

    showStatus(t("delete.deleted"));
    window.setTimeout(() => window.location.assign(homePath()), 900);
  } catch (error) {
    if (firebaseDeleted) {
      showStatus(t("delete.finalizePending"));
    } else {
      sessionStorage.removeItem("vdb_pending_account_deletion");
      showStatus(friendlyError(error));
    }
  } finally {
    // Once Firebase has deleted the identity, keep the controls locked if D1
    // finalization is still pending. Re-enabling them would imply another
    // deletion attempt is possible even though the Firebase user is gone.
    if (!firebaseDeleted || deletionFinalized) {
      if (deleteButton) deleteButton.disabled = false;
      if (googleButton) googleButton.disabled = false;
    }
  }
}

async function finalizePendingDeletion() {
  const deletionIntent = sessionStorage.getItem("vdb_pending_account_deletion");
  if (!deletionIntent) return true;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const response = await fetch("/api/auth/account/finalize-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ deletionIntent }),
      });
      if (response.ok) {
        sessionStorage.removeItem("vdb_pending_account_deletion");
        return true;
      }
      if (response.status < 500) return false;
    } catch {}
    await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
  }
  return false;
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    const finalized = await finalizePendingDeletion();
    if (finalized) window.location.replace("/login/");
    else showStatus(t("delete.finalizePending"));
    return;
  }

  const providers = providerIds(user);
  const hasPassword = providers.has("password");
  const hasGoogle = providers.has("google.com");
  if (passwordField) passwordField.hidden = !hasPassword;
  if (deleteButton) deleteButton.hidden = !hasPassword;
  if (googleButton) googleButton.hidden = !hasGoogle;
  if (!hasPassword && !hasGoogle) {
    showStatus(t("delete.unsupported"));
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