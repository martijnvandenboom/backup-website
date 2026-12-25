import { auth } from "/firebase-auth.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const signedOut = document.querySelector("#account-signed-out");
const emailLink = document.querySelector("#account-email");
const menuWrap = document.querySelector("#account-menu-wrap");
const menuToggle = document.querySelector(".account-menu-toggle");
const menu = document.querySelector("#account-menu");
const logoutButton = document.querySelector("#account-menu-logout");

function resetAccountMenu() {
  menu?.classList.remove("active");
  menuToggle?.setAttribute("aria-expanded", "false");
}

menuToggle?.addEventListener("click", (event) => {
  event.preventDefault();

  const shouldOpen = !menu?.classList.contains("active");
  document.querySelectorAll(".menu.active").forEach((openMenu) => {
    openMenu.classList.remove("active");
  });

  if (shouldOpen) {
    menu?.classList.add("active");
  }

  menuToggle.setAttribute("aria-expanded", String(shouldOpen));
});

document.addEventListener("click", (event) => {
  if (menu?.classList.contains("active") && !menuWrap?.contains(event.target)) {
    resetAccountMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu?.classList.contains("active")) {
    resetAccountMenu();
    menuToggle?.focus();
  }
});

logoutButton?.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await signOut(auth);
    window.location.assign("/login/");
  } catch {
    logoutButton.disabled = false;
    logoutButton.textContent = "Could not log out. Try again";
  }
});

let accountStateVersion = 0;

onAuthStateChanged(auth, async (user) => {
  const stateVersion = ++accountStateVersion;

  if (!user?.email || !user.emailVerified) {
    resetAccountMenu();
    menuWrap.hidden = true;
    emailLink.hidden = true;
    signedOut.hidden = false;
    return;
  }

  emailLink.hidden = true;
  menuWrap.hidden = true;
  signedOut.hidden = true;

  let displayLabel = user.email;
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
    if (response.ok) {
      const data = await response.json();
      const displayName = data.user?.profile?.displayName;
      if (typeof displayName === "string" && displayName.trim()) {
        displayLabel = displayName.trim();
      }
    }
  } catch {
    // Keep the email as a usable label if profile details cannot be loaded.
  }

  if (stateVersion !== accountStateVersion || auth.currentUser?.uid !== user.uid) {
    return;
  }

  emailLink.textContent = displayLabel;
  emailLink.title = displayLabel;
  emailLink.hidden = false;
  menuWrap.hidden = false;
  signedOut.hidden = true;
});