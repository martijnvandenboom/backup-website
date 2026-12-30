import { auth } from "/firebase-auth.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

document.documentElement.classList.add("fitness-auth-pending");

let checked = false;
onAuthStateChanged(auth, async (user) => {
  if (checked) return;
  checked = true;

  if (!user?.email || !user.emailVerified) {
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
    if (data.authenticated !== true || !data.user?.email) throw new Error("Account is not active");
    document.documentElement.classList.remove("fitness-auth-pending");
  } catch {
    await signOut(auth).catch(() => {});
    location.replace("/login/");
  }
});
