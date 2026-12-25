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

onAuthStateChanged(auth, (user) => {
  if (user?.email && user.emailVerified) {
    emailLink.textContent = user.email;
    emailLink.title = user.email;
    emailLink.hidden = false;
    menuWrap.hidden = false;
    signedOut.hidden = true;
    return;
  }

  resetAccountMenu();
  menuWrap.hidden = true;
  emailLink.hidden = true;
  signedOut.hidden = false;
});