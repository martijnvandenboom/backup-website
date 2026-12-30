const messages = {
  en: {
    "common.home": "← vandenboom.icu",
    "common.backAccount": "← Your account",
    "common.accountOptions": "Account options",
    "login.title": "Sign in · vandenboom.icu",
    "login.heading": "Sign in",
    "login.email": "Email address",
    "login.password": "Password",
    "login.submit": "Sign in",
    "login.forgot": "Forgot your password?",
    "login.or": "or",
    "login.google": "Continue with Google",
    "login.newHere": "New here?",
    "login.createAccount": "Create an account",
    "login.signingIn": "Signing in…",
    "login.openingGoogle": "Opening Google sign-in…",
    "login.emailTaken": "An account already exists for that email. Sign in or reset its password.",
    "login.invalidEmail": "Enter a valid email address.",
    "login.notRegistered": "You’re not registered yet. Create an account to get started.",
    "login.wrongPassword": "That password doesn’t match this account. Check it and try again.",
    "login.invalidCredential": "We couldn’t sign you in with these details. If you haven’t registered yet, create an account; otherwise try again with your account details.",
    "login.weakPassword": "Choose a stronger password.",
    "login.tooMany": "Too many attempts. Wait a little and try again.",
    "login.popupBlocked": "Your browser blocked the Google sign-in window. Allow popups and try again.",
    "login.genericError": "Unable to complete sign-in right now. Please try again.",
    "login.verificationSent": "Firebase accepted a verification email request. Check your inbox and spam folder. You can delete this pending account if you no longer want to use it.",
    "login.verificationFailed": "Your email is not verified yet, and Firebase couldn’t send a verification email. You can retry later or delete this pending account.",
    "login.deleteAccount": "Delete account",
    "login.inactive": "Your application profile is not active.",
    "register.title": "Create account · vandenboom.icu",
    "register.heading": "Create your account",
    "register.intro": "Register with your email address. Verify it before using your account.",
    "register.creating": "Creating your account…",
    "register.firebaseInfo": "We use Firebase Authentication to verify email addresses and manage sign-in.",
    "register.email": "Email address",
    "register.password": "Password",
    "register.hint": "Use at least 12 characters.",
    "register.submit": "Create account",
    "register.or": "or",
    "register.google": "Continue with Google",
    "register.message": "Your next steps",
    "register.accountEmail": "Account email:",
    "register.resendInfo": "If the message did not arrive or its link expired,",
    "register.resendLink": "resend the verification email",
    "register.resendPassword": "Password",
    "register.resendSubmit": "Send a fresh verification email",
    "register.continue": "Continue to sign in",
    "register.already": "Already registered?",
    "register.signIn": "Sign in",
    "register.checkInbox": "Check your inbox",
    "register.emailRequestSent": "Firebase accepted a request to send a verification email to this address. This confirms the request, not delivery. Look for a message from noreply@vandenboom-icu.firebaseapp.com in your inbox or junk folder. If it does not arrive, continue to sign in with this email and password; Firebase will try to send another verification email.",
    "register.emailRequestFailed": "Your Firebase account was created, but Firebase could not confirm the verification email request. Continue to sign in with this email and password to try requesting verification again.",
    "register.profileSyncFailed": "Your Firebase sign-in was created, but the application profile could not be initialized. Sign in again to retry profile setup; if the problem continues, contact support.",
    "register.resending": "Requesting a fresh verification email…",
    "register.alreadyVerified": "This email address is already verified. Continue to sign in.",
    "register.resent": "Firebase accepted a new verification email request. This confirms the request, not delivery. Look for noreply@vandenboom-icu.firebaseapp.com in your inbox or junk folder.",
    "reset.title": "Reset password · vandenboom.icu",
    "reset.heading": "Reset your password",
    "reset.info": "Enter your email address and Firebase will send a password reset link if an account exists.",
    "reset.email": "Email address",
    "reset.submit": "Send reset link",
    "reset.sending": "Sending reset link…",
    "reset.sent": "If an account exists for that address, Firebase has sent a password reset link.",
    "reset.failed": "Unable to send the reset link right now. Check the address and try again.",
    "reset.back": "Back to sign in",
    "verify.title": "Verify email · vandenboom.icu",
    "verify.heading": "Verify your email",
    "verify.info": "Open the verification link in the email from Firebase, then sign in.",
    "verify.continue": "Continue to sign in",
    "verify.missing": "Verification link is missing or invalid.",
    "verify.complete": "Your email address has been verified.",
    "verify.failed": "Verification could not be completed.",
    "verify.offline": "Unable to contact the server. Please try again.",
    "account.title": "Your account · vandenboom.icu",
    "account.heading": "Your account",
    "account.loading": "Loading account…",
    "account.signedIn": "Signed in as {email}",
    "account.profile": "Profile settings",
    "account.delete": "Delete account",
    "account.signOut": "Sign out",
    "settings.title": "Profile settings · vandenboom.icu",
    "settings.heading": "Profile settings",
    "settings.info": "Update the profile details saved with your vandenboom.icu account.",
    "settings.displayName": "Display name",
    "settings.firstName": "First name",
    "settings.lastName": "Last name",
    "settings.phone": "Phone number",
    "settings.country": "Country or region",
    "settings.save": "Save settings",
    "settings.saved": "Your profile settings have been saved.",
    "settings.saving": "Saving your settings…",
    "settings.loadFailed": "We couldn’t load your profile. Please sign in again and retry.",
    "settings.saveFailed": "Unable to save your profile settings.",
    "delete.title": "Delete account · vandenboom.icu",
    "delete.heading": "Delete account",
    "delete.info": "This permanently deletes your Firebase sign-in and the profile details stored for your vandenboom.icu account. This action cannot be undone.",
    "delete.password": "Current password",
    "delete.confirm": "Type DELETE to confirm",
    "delete.submit": "Delete my account",
    "delete.google": "Confirm with Google and delete",
    "delete.cancel": "Cancel and return to your account",
    "delete.wrongPassword": "The password could not be confirmed. Check it and try again.",
    "delete.popupBlocked": "Your browser blocked the Google sign-in window. Allow popups and try again.",
    "delete.popupCancelled": "Google confirmation was cancelled.",
    "delete.recentLogin": "Please sign in again, then return to this page and retry.",
    "delete.genericError": "We couldn’t delete your account. Please try again.",
    "delete.typeConfirm": "Type DELETE exactly to confirm account removal.",
    "delete.enterPassword": "Enter your current password to continue.",
    "delete.confirming": "Confirming your identity…",
    "delete.dataFailed": "We couldn’t remove your account data. Your Firebase sign-in is still intact; please try again.",
    "delete.deleted": "Your account has been deleted. Returning to vandenboom.icu…",
    "delete.cleanupFailed": "Your vandenboom.icu profile data was removed, but Firebase could not finish deleting the sign-in. Sign in again and retry account deletion; the cleanup can be safely repeated.",
    "delete.unsupported": "This sign-in method cannot be confirmed here. Sign out and sign in again before retrying.",
    "action.title": "Account verification · vandenboom.icu",
    "action.heading": "Confirming your email",
    "action.wait": "Please wait while we confirm your email address.",
    "action.password": "New password",
    "action.hint": "Use at least 12 characters.",
    "action.update": "Update password",
    "action.continue": "Continue to sign in",
    "action.confirmed": "Your email address is confirmed. Redirecting to sign in in {seconds} seconds.",
    "action.verifiedHeading": "Email address confirmed",
    "action.updatedHeading": "Email update confirmed",
    "action.verified": "Your email address has been verified. You can now sign in to vandenboom.icu.",
    "action.expiredVerify": "This verification link may have expired or already been used. Sign in to vandenboom.icu to request another verification email.",
    "action.incomplete": "This account link is incomplete. Request a new email from vandenboom.icu.",
    "action.unusable": "This link can’t be used",
    "action.choosePassword": "Choose a new password",
    "action.enterPassword": "Enter a new password for your vandenboom.icu account.",
    "action.updating": "Updating your password…",
    "action.passwordUpdated": "Password updated",
    "action.passwordSuccess": "Your password has been updated. You can now sign in to vandenboom.icu.",
    "action.passwordFailed": "We couldn’t update your password. Choose a new password and try again.",
    "action.expiredReset": "This password reset link may have expired or already been used. Request a new reset email from vandenboom.icu.",
    "action.unsupported": "This account link isn’t supported. Request a new email from vandenboom.icu.",
  },
  nl: {
    "common.home": "← vandenboom.icu",
    "common.backAccount": "← Je account",
    "common.accountOptions": "Accountopties",
    "login.title": "Inloggen · vandenboom.icu",
    "login.heading": "Inloggen",
    "login.email": "E-mailadres",
    "login.password": "Wachtwoord",
    "login.submit": "Inloggen",
    "login.forgot": "Wachtwoord vergeten?",
    "login.or": "of",
    "login.google": "Doorgaan met Google",
    "login.newHere": "Nieuw hier?",
    "login.createAccount": "Account aanmaken",
    "login.signingIn": "Je wordt ingelogd…",
    "login.openingGoogle": "Google-inlogvenster openen…",
    "login.emailTaken": "Er bestaat al een account met dit e-mailadres. Log in of stel het wachtwoord opnieuw in.",
    "login.invalidEmail": "Vul een geldig e-mailadres in.",
    "login.notRegistered": "Je bent nog niet geregistreerd. Maak een account aan om verder te gaan.",
    "login.wrongPassword": "Dit wachtwoord hoort niet bij dit account. Controleer het en probeer het opnieuw.",
    "login.invalidCredential": "Inloggen met deze gegevens is niet gelukt. Ben je nog niet geregistreerd, maak dan een account aan. Probeer anders opnieuw met je accountgegevens.",
    "login.weakPassword": "Kies een sterker wachtwoord.",
    "login.tooMany": "Te veel pogingen. Wacht even en probeer het opnieuw.",
    "login.popupBlocked": "Je browser heeft het Google-inlogvenster geblokkeerd. Sta pop-ups toe en probeer het opnieuw.",
    "login.genericError": "Inloggen is nu niet gelukt. Probeer het opnieuw.",
    "login.verificationSent": "Firebase heeft het verzoek voor een verificatiemail geaccepteerd. Controleer je inbox en spammap. Je kunt dit account verwijderen als je het niet meer wilt gebruiken.",
    "login.verificationFailed": "Je e-mailadres is nog niet geverifieerd en Firebase kon geen verificatiemail aanvragen. Probeer het later opnieuw of verwijder dit account.",
    "login.deleteAccount": "Account verwijderen",
    "login.inactive": "Je accountprofiel is niet actief.",
    "register.title": "Account aanmaken · vandenboom.icu",
    "register.heading": "Maak je account aan",
    "register.intro": "Registreer met je e-mailadres. Verifieer het voordat je je account gebruikt.",
    "register.creating": "Account aanmaken…",
    "register.firebaseInfo": "We gebruiken Firebase Authentication om e-mailadressen te verifiëren en inloggen te beheren.",
    "register.email": "E-mailadres",
    "register.password": "Wachtwoord",
    "register.hint": "Gebruik minimaal 12 tekens.",
    "register.submit": "Account aanmaken",
    "register.or": "of",
    "register.google": "Doorgaan met Google",
    "register.message": "Volgende stappen",
    "register.accountEmail": "Account e-mailadres:",
    "register.resendInfo": "Heb je het bericht niet ontvangen of is de link verlopen?",
    "register.resendLink": "verstuur de verificatiemail opnieuw",
    "register.resendPassword": "Wachtwoord",
    "register.resendSubmit": "Nieuwe verificatiemail versturen",
    "register.continue": "Doorgaan naar inloggen",
    "register.already": "Heb je al een account?",
    "register.signIn": "Inloggen",
    "register.checkInbox": "Controleer je inbox",
    "register.emailRequestSent": "Firebase heeft het verzoek voor een verificatiemail geaccepteerd. Dit bevestigt het verzoek, niet de bezorging. Zoek naar noreply@vandenboom-icu.firebaseapp.com in je inbox of spammap. Komt de mail niet aan, log dan in met dit e-mailadres en wachtwoord; Firebase probeert opnieuw een verificatiemail te versturen.",
    "register.emailRequestFailed": "Je Firebase-account is aangemaakt, maar Firebase kon het verzoek voor de verificatiemail niet bevestigen. Log in met dit e-mailadres en wachtwoord om de verificatie opnieuw aan te vragen.",
    "register.profileSyncFailed": "Je Firebase-inlogaccount is aangemaakt, maar het accountprofiel kon niet worden ingesteld. Log opnieuw in om dit te proberen. Blijft het probleem bestaan, neem dan contact op met support.",
    "register.resending": "Nieuwe verificatiemail aanvragen…",
    "register.alreadyVerified": "Dit e-mailadres is al geverifieerd. Ga verder met inloggen.",
    "register.resent": "Firebase heeft een nieuw verzoek voor een verificatiemail geaccepteerd. Dit bevestigt het verzoek, niet de bezorging. Zoek naar noreply@vandenboom-icu.firebaseapp.com in je inbox of spammap.",
    "reset.title": "Wachtwoord opnieuw instellen · vandenboom.icu",
    "reset.heading": "Wachtwoord opnieuw instellen",
    "reset.info": "Vul je e-mailadres in. Als er een account bestaat, stuurt Firebase een link om je wachtwoord opnieuw in te stellen.",
    "reset.email": "E-mailadres",
    "reset.submit": "Herstellink versturen",
    "reset.sending": "Herstellink versturen…",
    "reset.sent": "Als er een account bestaat voor dit adres, heeft Firebase een link verstuurd om je wachtwoord opnieuw in te stellen.",
    "reset.failed": "De herstellink kon nu niet worden verstuurd. Controleer het adres en probeer het opnieuw.",
    "reset.back": "Terug naar inloggen",
    "verify.title": "E-mailadres verifiëren · vandenboom.icu",
    "verify.heading": "Verifieer je e-mailadres",
    "verify.info": "Open de verificatielink in de e-mail van Firebase en log daarna in.",
    "verify.continue": "Doorgaan naar inloggen",
    "verify.missing": "De verificatielink ontbreekt of is ongeldig.",
    "verify.complete": "Je e-mailadres is geverifieerd.",
    "verify.failed": "De verificatie kon niet worden afgerond.",
    "verify.offline": "Er kan geen verbinding met de server worden gemaakt. Probeer het opnieuw.",
    "account.title": "Je account · vandenboom.icu",
    "account.heading": "Je account",
    "account.loading": "Account laden…",
    "account.signedIn": "Ingelogd als {email}",
    "account.profile": "Profielinstellingen",
    "account.delete": "Account verwijderen",
    "account.signOut": "Uitloggen",
    "settings.title": "Profielinstellingen · vandenboom.icu",
    "settings.heading": "Profielinstellingen",
    "settings.info": "Werk de profielgegevens bij die bij je vandenboom.icu-account zijn opgeslagen.",
    "settings.displayName": "Weergavenaam",
    "settings.firstName": "Voornaam",
    "settings.lastName": "Achternaam",
    "settings.phone": "Telefoonnummer",
    "settings.country": "Land of regio",
    "settings.save": "Instellingen opslaan",
    "settings.saved": "Je profielinstellingen zijn opgeslagen.",
    "settings.saving": "Instellingen opslaan…",
    "settings.loadFailed": "Je profiel kon niet worden geladen. Log opnieuw in en probeer het nog eens.",
    "settings.saveFailed": "Je profielinstellingen konden niet worden opgeslagen.",
    "delete.title": "Account verwijderen · vandenboom.icu",
    "delete.heading": "Account verwijderen",
    "delete.info": "Hiermee verwijder je definitief je Firebase-inloggegevens en profielgegevens die bij je vandenboom.icu-account zijn opgeslagen. Deze actie kan niet ongedaan worden gemaakt.",
    "delete.password": "Huidig wachtwoord",
    "delete.confirm": "Typ DELETE om te bevestigen",
    "delete.submit": "Mijn account verwijderen",
    "delete.google": "Bevestig met Google en verwijder",
    "delete.cancel": "Annuleren en terug naar je account",
    "delete.wrongPassword": "Het wachtwoord kon niet worden bevestigd. Controleer het en probeer het opnieuw.",
    "delete.popupBlocked": "Je browser heeft het Google-inlogvenster geblokkeerd. Sta pop-ups toe en probeer het opnieuw.",
    "delete.popupCancelled": "De Google-bevestiging is geannuleerd.",
    "delete.recentLogin": "Log opnieuw in, ga daarna terug naar deze pagina en probeer het nogmaals.",
    "delete.genericError": "Je account kon niet worden verwijderd. Probeer het opnieuw.",
    "delete.typeConfirm": "Typ exact DELETE om het verwijderen van je account te bevestigen.",
    "delete.enterPassword": "Vul je huidige wachtwoord in om verder te gaan.",
    "delete.confirming": "Je identiteit bevestigen…",
    "delete.dataFailed": "Je accountgegevens konden niet worden verwijderd. Je Firebase-inlogaccount is nog intact; probeer het opnieuw.",
    "delete.deleted": "Je account is verwijderd. Je wordt teruggestuurd naar vandenboom.icu…",
    "delete.cleanupFailed": "Je vandenboom.icu-profielgegevens zijn verwijderd, maar Firebase kon het inlogaccount niet verwijderen. Log opnieuw in en probeer het account opnieuw te verwijderen; de opschoning kan veilig worden herhaald.",
    "delete.unsupported": "Deze inlogmethode kan hier niet worden bevestigd. Log uit en opnieuw in voordat je het weer probeert.",
    "action.title": "Accountverificatie · vandenboom.icu",
    "action.heading": "Je e-mailadres bevestigen",
    "action.wait": "Even geduld terwijl we je e-mailadres bevestigen.",
    "action.password": "Nieuw wachtwoord",
    "action.hint": "Gebruik minimaal 12 tekens.",
    "action.update": "Wachtwoord bijwerken",
    "action.continue": "Doorgaan naar inloggen",
    "action.confirmed": "Je e-mailadres is bevestigd. Je wordt over {seconds} seconden doorgestuurd naar de inlogpagina.",
    "action.verifiedHeading": "E-mailadres bevestigd",
    "action.updatedHeading": "E-mailwijziging bevestigd",
    "action.verified": "Je e-mailadres is geverifieerd. Je kunt nu inloggen bij vandenboom.icu.",
    "action.expiredVerify": "Deze verificatielink is mogelijk verlopen of al gebruikt. Log in bij vandenboom.icu om een nieuwe verificatiemail aan te vragen.",
    "action.incomplete": "Deze accountlink is onvolledig. Vraag een nieuwe e-mail aan via vandenboom.icu.",
    "action.unusable": "Deze link kan niet worden gebruikt",
    "action.choosePassword": "Kies een nieuw wachtwoord",
    "action.enterPassword": "Vul een nieuw wachtwoord in voor je vandenboom.icu-account.",
    "action.updating": "Wachtwoord bijwerken…",
    "action.passwordUpdated": "Wachtwoord bijgewerkt",
    "action.passwordSuccess": "Je wachtwoord is bijgewerkt. Je kunt nu inloggen bij vandenboom.icu.",
    "action.passwordFailed": "Je wachtwoord kon niet worden bijgewerkt. Kies een nieuw wachtwoord en probeer het opnieuw.",
    "action.expiredReset": "Deze link om je wachtwoord opnieuw in te stellen is mogelijk verlopen of al gebruikt. Vraag een nieuwe herstellink aan via vandenboom.icu.",
    "action.unsupported": "Deze accountlink wordt niet ondersteund. Vraag een nieuwe e-mail aan via vandenboom.icu.",
  },
};

function readCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : "";
}

export function rememberLanguage(language) {
  if (language !== "nl" && language !== "en") return;
  document.cookie = `vdb-language=${language}; Path=/; Max-Age=31536000; SameSite=Lax`;
  try { localStorage.setItem("vdb-language", language); } catch {}
}

function getLanguage() {
  const urlLanguage = new URLSearchParams(location.search).get("lang");
  if (urlLanguage === "nl" || urlLanguage === "en") return urlLanguage;
  const cookieLanguage = readCookie("vdb-language");
  if (cookieLanguage === "nl" || cookieLanguage === "en") return cookieLanguage;
  try {
    const stored = localStorage.getItem("vdb-language");
    if (stored === "nl" || stored === "en") return stored;
  } catch {}
  return "nl";
}

export const language = getLanguage();

export function t(key, variables = {}) {
  let value = messages[language][key] || messages.en[key] || key;
  for (const [name, replacement] of Object.entries(variables)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }
  return value;
}

export function homePath() {
  return language === "en" ? "/en/" : "/";
}

export function loginPath() {
  return `/login/?lang=${language}`;
}

export function applyI18n() {
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
    if (element instanceof HTMLAnchorElement) {
      if (element.dataset.i18n === "common.home") element.href = homePath();
      if (element.getAttribute("href") === "/login/") element.href = loginPath();
    }
  }
  for (const element of document.querySelectorAll("[data-i18n-aria-label]")) {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  }
  for (const element of document.querySelectorAll("[data-i18n-placeholder]")) {
    element.setAttribute("placeholder", t(element.dataset.i18nPlaceholder));
  }
  const title = document.querySelector("title[data-i18n]");
  if (title) document.title = t(title.dataset.i18n);
  rememberLanguage(language);
}

applyI18n();
