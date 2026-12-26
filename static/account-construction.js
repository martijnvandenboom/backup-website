import { auth } from "/firebase-auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const status = document.querySelector("#conversation-access-status");
const page = document.querySelector("#service-conversation");
const greeting = document.querySelector("#conversation-greeting");
let authCheckVersion = 0;
let activeUser = null;

const copy = {
  nl: {
    status: "Je account wordt gecontroleerd…",
    home: "← vandenboom.icu",
    kicker: "Een eerste gesprek",
    heading: "Waar kan ik je mee helpen?",
    lead: "Ik hoor graag wat je in gedachten hebt. Of je nu precies weet wat je nodig hebt of het nog aan het uitzoeken bent, we kunnen het samen bespreken.",
    startHeading: "Laten we beginnen met wat voor jou belangrijk is",
    startCopy: "Vertel me wat je wilt bereiken, welke dienst of ondersteuning je zoekt en welke vragen je wilt bespreken. Je hoeft nog niet alles uitgedacht te hebben voordat we praten.",
    nextHeading: "We kunnen praten op een manier die bij je past",
    nextCopy: "We kunnen bellen, koffie drinken, online koffie drinken of een afspraak maken. Laat me weten wat prettig voelt; dan bespreken we je wensen en een passende volgende stap.",
    contact: "Bespreek je wensen met Martijn",
    account: "Terug naar je account",
    greeting: (name, email) => `Beste ${name}, bedankt voor je registratie met het e-mailadres: ${email}.`,
    fallbackName: "lezer",
    error: "Ik kon je account niet bevestigen. Log <a href=\"/login/\">in</a> en probeer het opnieuw.",
  },
  en: {
    status: "Checking your account…",
    home: "← vandenboom.icu",
    kicker: "A first conversation",
    heading: "What would you like a hand with?",
    lead: "I’d be glad to hear what you have in mind. Whether you know exactly what you need or are still working it out, we can talk through it together.",
    startHeading: "Let’s start with what matters to you",
    startCopy: "Tell me what you’re hoping to achieve, the service or support you’re looking for, and any questions you’d like to explore. You don’t need to have everything figured out before we talk.",
    nextHeading: "We can talk in a way that suits you",
    nextCopy: "We could have a chat, meet over coffee, have an online coffee, or arrange a meeting. Let me know what feels comfortable, and we can discuss your needs and a useful next step.",
    contact: "Start a conversation with Martijn",
    account: "Back to your account",
    greeting: (name, email) => `Dear ${name}, thank you for registering with your email address: ${email}.`,
    fallbackName: "reader",
    error: "I couldn’t confirm your account. Please <a href=\"/login/\">sign in</a> and try again.",
  },
};

const requestedLanguage = new URLSearchParams(window.location.search).get("lang");
const documentLanguage = document.documentElement.lang.toLowerCase().startsWith("nl") ? "nl" : "en";
const language = requestedLanguage === "nl" || requestedLanguage === "en" ? requestedLanguage : documentLanguage;
const homeLink = document.querySelector("#conversation-home-link");
homeLink.href = language === "en" ? "/en/" : "/";
document.cookie = "vdb-language=" + language + "; Path=/; Max-Age=31536000; SameSite=Lax";
try { localStorage.setItem("vdb-language", language); } catch {}
const text = copy[language];
document.title = language === "nl"
  ? "Een gesprek over wat je nodig hebt · vandenboom.icu"
  : "A conversation about what you need · vandenboom.icu";
status.textContent = text.status;
document.querySelector("#conversation-home-link").textContent = text.home;
document.querySelector("#conversation-kicker").textContent = text.kicker;
document.querySelector("#conversation-heading").textContent = text.heading;
document.querySelector("#conversation-lead").textContent = text.lead;
document.querySelector("#conversation-start").textContent = text.startHeading;
document.querySelector("#conversation-start-copy").textContent = text.startCopy;
document.querySelector("#conversation-next").textContent = text.nextHeading;
document.querySelector("#conversation-next-copy").textContent = text.nextCopy;
document.querySelector("#conversation-contact").textContent = text.contact;
document.querySelector("#conversation-account-link").textContent = text.account;

function renderGreeting() {
  if (!activeUser) return;
  const profile = activeUser.profile || {};
  const name = [profile.firstName, profile.displayName]
    .find((value) => typeof value === "string" && value.trim());
  const greetingName = name ? name.trim() : text.fallbackName;
  greeting.textContent = text.greeting(greetingName, activeUser.email);
}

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

    activeUser = { ...data.user, email: user.email };
    renderGreeting();
    page.hidden = false;
    status.hidden = true;
  } catch {
    if (version !== authCheckVersion) return;
    status.innerHTML = text.error;
  }
});
