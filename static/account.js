import { auth } from "/firebase-auth.js";
import { homePath, t } from "/i18n.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const status = document.querySelector("#account-status");
const logout = document.querySelector("#logout");

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.replace("/login/");
    return;
  }
  if (!user.emailVerified) {
    await signOut(auth);
    location.replace("/login/");
    return;
  }

  try {
    const token = await user.getIdToken();
    const response = await fetch("/api/auth/me", {
      headers: { "Authorization": `Bearer ${token}`, "Accept": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Profile unavailable");
    const data = await response.json();
    status.textContent = t("account.signedIn", { email: data.user.email });
  } catch {
    await signOut(auth);
    location.replace("/login/");
  }
});

logout?.addEventListener("click", async () => {
  logout.disabled = true;
  await signOut(auth);
  location.assign(homePath());
});
