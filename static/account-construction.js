import { auth } from "/firebase-auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const status = document.querySelector("#conversation-access-status");
const page = document.querySelector("#service-conversation");
const greeting = document.querySelector("#conversation-greeting");
let authCheckVersion = 0;

onAuthStateChanged(auth, async (user) => {
  const version = ++authCheckVersion;
  if (!user?.email || !user.emailVerified) {
    window.location.replace("/login/");
    return;
  }

  try {
    const token = await user.getIdToken();
    const response = await fetch("/api/auth/me", {
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/json",
      },
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) {
      window.location.replace("/login/");
      return;
    }

    const data = await response.json();
    if (version !== authCheckVersion || auth.currentUser?.uid !== user.uid) return;
    if (!data.authenticated || !data.user) {
      window.location.replace("/login/");
      return;
    }

    const profile = data.user.profile || {};
    const name = [profile.firstName, profile.displayName]
      .find((value) => typeof value === "string" && value.trim());
    const greetingName = name ? name.trim() : "reader";
    greeting.textContent = `Dear ${greetingName}, thank you for registering with your email address: ${user.email}.`;
    page.hidden = false;
    status.hidden = true;
  } catch {
    if (version !== authCheckVersion) return;
    status.innerHTML = "I couldn’t confirm your account. Please <a href=\"/login/\">sign in</a> and try again.";
  }
});
