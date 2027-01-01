import { auth } from "/firebase-auth.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

document.documentElement.classList.add("fitness-auth-pending");

let resolveReady;
const ready = new Promise((resolve) => { resolveReady = resolve; });
let completed = false;

function finish(result) {
  if (completed) return;
  completed = true;
  resolveReady(result);
  window.dispatchEvent(new CustomEvent("fitness-auth-ready", { detail: result }));
}

window.fitnessAuth = {
  token: null,
  ready,
  setToken(token) {
    window.fitnessAuth.token = token || null;
  },
  getToken() {
    return window.fitnessAuth.token;
  },
  async getFreshToken() {
    const user = auth.currentUser;
    if (!user || !user.email || !user.emailVerified) return null;
    const token = await user.getIdToken();
    window.fitnessAuth.setToken(token);
    return token;
  },
};

onAuthStateChanged(auth, async (user) => {
  if (completed) return;

  if (!user?.email || !user.emailVerified) {
    window.fitnessAuth.setToken(null);
    finish({ authenticated: false, reason: "signed-out" });
    await signOut(auth).catch(() => {});
    location.replace("/login/");
    return;
  }

  try {
    const token = await user.getIdToken();
    const response = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Account validation failed");
    const data = await response.json();
    if (data.authenticated !== true || !data.user?.email) {
      throw new Error("Account is not active");
    }

    window.fitnessAuth.setToken(token);
    document.documentElement.classList.remove("fitness-auth-pending");
    finish({ authenticated: true });
  } catch {
    window.fitnessAuth.setToken(null);
    finish({ authenticated: false, reason: "validation-failed" });
    await signOut(auth).catch(() => {});
    location.replace("/login/");
  }
});

// Do not leave a protected page blank if Firebase fails to initialise.
setTimeout(() => {
  if (completed) return;
  document.documentElement.classList.remove("fitness-auth-pending");
  finish({ authenticated: false, reason: "initialisation-timeout" });
}, 12000);
