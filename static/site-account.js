import { auth } from "/firebase-auth.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const signedOut = document.querySelector("#account-signed-out");
const emailLink = document.querySelector("#account-email");
const menuWrap = document.querySelector("#account-menu-wrap");
const menuToggle = document.querySelector("#account-menu-toggle");
const menu = document.querySelector("#account-menu");
const logoutButton = document.querySelector("#account-menu-logout");

function setMenuOpen(open) {
  if (!menu || !menuToggle) return;
  menu.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close account menu" : "Open account menu");
}

menuToggle?.addEventListener("click", () => {
  setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("click", (event) => {
  if (menuWrap && !menuWrap.contains(event.target)) setMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

menu?.querySelectorAll("a").forEach((item) => {
  item.addEventListener("click", () => setMenuOpen(false));
});

logoutButton?.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await signOut(auth);
    window.location.assign("/login/");
  } catch {
    logoutButton.disabled = false;
    logoutButton.textContent = "Could not sign out. Try again";
  }
});

onAuthStateChanged(auth, (user) => {
  if (user?.email && user.emailVerified) {
    emailLink.textContent = user.email;
    emailLink.title = user.email;
    emailLink.hidden = false;
    menuWrap.hidden = false;
    signedOut.hidden = true;
    return;
  }

  setMenuOpen(false);
  menuWrap.hidden = true;
  emailLink.hidden = true;
  signedOut.hidden = false;
});