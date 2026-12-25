import { auth } from "/firebase-auth.js";
import { t } from "/i18n.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.querySelector("#profile-settings-form");
const status = document.querySelector("#profile-settings-status");
const saveButton = document.querySelector("#save-profile");

function showStatus(message) {
  if (status) status.textContent = message;
}

async function requestProfile(user, options) {
  const token = await user.getIdToken();
  const response = await fetch(options.url, {
    method: options.method,
    headers: {
      "Authorization": "Bearer " + token,
      "Accept": "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    credentials: "same-origin",
    cache: "no-store",
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : t("settings.saveFailed"));
  return data;
}

onAuthStateChanged(auth, async (user) => {
  if (!user || !user.emailVerified) {
    if (user) await signOut(auth);
    window.location.replace("/login/");
    return;
  }

  try {
    const data = await requestProfile(user, { method: "GET", url: "/api/auth/me" });
    const profile = data.user?.profile || {};
    for (const name of ["displayName", "firstName", "lastName", "phone", "country"]) {
      const field = form?.elements.namedItem(name);
      if (field) field.value = profile[name] || "";
    }
    showStatus("");
  } catch {
    showStatus(t("settings.loadFailed"));
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    window.location.assign("/login/");
    return;
  }

  const values = new FormData(form);
  const body = {};
  for (const name of ["displayName", "firstName", "lastName", "phone", "country"]) {
    const value = String(values.get(name) || "").trim();
    body[name] = value || null;
  }

  if (saveButton) saveButton.disabled = true;
  showStatus(t("settings.saving"));
  try {
    await requestProfile(user, { method: "PATCH", url: "/api/auth/profile", body });
    showStatus(t("settings.saved"));
  } catch (error) {
    showStatus(error instanceof Error ? error.message : t("settings.saveFailed"));
  } finally {
    if (saveButton) saveButton.disabled = false;
  }
});