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
const monitorLink = document.querySelector("#account-menu-monitor");
const usersLink = document.querySelector("#account-menu-users");
const fitnessLink = document.querySelector("#account-menu-fitness");

function rememberCurrentLanguage() {
  const language = document.documentElement.lang.toLowerCase().startsWith("nl") ? "nl" : "en";
  document.cookie = `vdb-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
  try { localStorage.setItem("vdb-language", language); } catch {}
}

rememberCurrentLanguage();
document.querySelectorAll("#lang-menu a[lang]").forEach((link) => {
  link.addEventListener("click", async (event) => {
    const language = link.lang.toLowerCase().startsWith("nl") ? "nl" : "en";
    document.cookie = `vdb-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
    try { localStorage.setItem("vdb-language", language); } catch {}
    const user = auth.currentUser;
    if (user?.emailVerified) {
      event.preventDefault();
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/auth/profile", {
          method: "PATCH",
          headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json", "Accept": "application/json" },
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify({ preferredLanguage: language }),
        });
        if (!response.ok) console.error("[language] Could not save account language preference", { status: response.status, response: (await response.text()).slice(0, 1000), preferredLanguage: language });
      } catch (error) {
        console.error("[language] Failed to save account language preference", error);
      }
      window.location.assign(link.href);
    }
  });
});

const accountCopy = {
  nl: {
    status: "Accountstatus",
    login: "Inloggen",
    register: "Registreren",
    openMenu: "Accountmenu openen",
    menu: "Accountmenu",
    items: ["Account", "Profiel", "Constructie"],
    monitor: "Monitor",
    users: "Gebruikers",
    fitness: "Fitness",
    logout: "Uitloggen",
    logoutError: "Uitloggen mislukt. Probeer het opnieuw",
  },
  en: {
    status: "Account status",
    login: "Login",
    register: "Register",
    openMenu: "Open account menu",
    menu: "Account menu",
    items: ["Account", "Profile", "Construction"],
    monitor: "Monitor",
    users: "Users",
    fitness: "Fitness",
    logout: "Log out",
    logoutError: "Could not log out. Try again",
  },
};

function applyAccountLanguage() {
  const language = document.documentElement.lang.toLowerCase().startsWith("nl") ? "nl" : "en";
  const text = accountCopy[language];
  const bar = document.querySelector("#account-bar");
  if (bar) bar.setAttribute("aria-label", text.status);
  if (signedOut) {
    const links = signedOut.querySelectorAll("a");
    if (links[0]) links[0].textContent = text.login;
    if (links[1]) links[1].textContent = text.register;
  }
  if (menuToggle) {
    menuToggle.setAttribute("aria-label", text.openMenu);
    menuToggle.title = text.menu;
  }
  if (menu) {
    menu.setAttribute("aria-label", text.menu);
    const links = menu.querySelectorAll("a");
    text.items.forEach((label, index) => {
      if (links[index]) links[index].textContent = label;
    });
  }
  if (monitorLink) monitorLink.textContent = text.monitor;
  if (usersLink) usersLink.textContent = text.users;
  if (fitnessLink) fitnessLink.textContent = text.fitness;
  if (logoutButton) logoutButton.textContent = text.logout;
  if (logoutButton && !logoutButton.disabled) logoutButton.dataset.logoutError = text.logoutError;
}

applyAccountLanguage();
document.addEventListener("site-language-change", applyAccountLanguage);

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
    window.location.assign(document.documentElement.lang.toLowerCase().startsWith("en") ? "/en/" : "/");
  } catch {
    logoutButton.disabled = false;
    logoutButton.textContent = logoutButton.dataset.logoutError || "Could not log out. Try again";
  }
});

let accountStateVersion = 0;

onAuthStateChanged(auth, async (user) => {
  const stateVersion = ++accountStateVersion;

  if (!user?.email || !user.emailVerified) {
    resetAccountMenu();
    menuWrap.hidden = true;
    if (monitorLink) monitorLink.hidden = true;
    if (usersLink) usersLink.hidden = true;
    if (fitnessLink) fitnessLink.hidden = true;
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
      const isAdmin = data.user?.role === "admin";
      if (monitorLink) monitorLink.hidden = !isAdmin;
      if (usersLink) usersLink.hidden = !isAdmin;
      if (fitnessLink) fitnessLink.hidden = data.authenticated !== true;
      const preferredLanguage = data.user?.profile?.preferredLanguage;
      const currentLanguage = document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "nl";
      if ((preferredLanguage === "en" || preferredLanguage === "nl") && preferredLanguage !== currentLanguage) {
        const target = preferredLanguage === "en" ? "/en/" : "/";
        if (window.location.pathname !== target) {
          window.location.replace(target);
          return;
        }
      }
      const displayName = data.user?.profile?.displayName;
      if (typeof displayName === "string" && displayName.trim()) {
        displayLabel = displayName.trim();
      }
    }
  } catch {
    if (monitorLink) monitorLink.hidden = true;
    if (usersLink) usersLink.hidden = true;
    if (fitnessLink) fitnessLink.hidden = true;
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
