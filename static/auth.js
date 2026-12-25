const message = document.querySelector("#message");
const show = (text) => { if (message) message.textContent = text; };

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const submit = event.currentTarget.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show("Creating your account…");
  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      credentials: "same-origin",
      cache: "no-store",
    });
    const result = await response.json();
    show(result.message ?? result.error ?? "Registration could not be completed.");
  } catch {
    show("Unable to contact the server. Please try again.");
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#login-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const submit = event.currentTarget.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show("Signing in…");
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      credentials: "same-origin",
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Sign-in failed.");
    location.assign("/account/");
  } catch (error) {
    show(error.message ?? "Sign-in failed.");
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#passkey-button")?.addEventListener("click", async () => {
  const email = document.querySelector('#login-form input[name="email"]').value.trim();
  if (!email) { show("Enter your email address first."); return; }
  show("Waiting for your passkey…");
  try {
    // Load the passkey library only when the user explicitly chooses passkey sign-in.
    // A CDN failure must never prevent password-form handlers from being installed.
    const { startAuthentication } = await import("https://esm.sh/@simplewebauthn/browser@14.2.1");
    const optionsResponse = await fetch("/api/auth/passkeys?action=authentication-options", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }), credentials: "same-origin", cache: "no-store",
    });
    const options = await optionsResponse.json();
    if (!optionsResponse.ok) throw new Error(options.error ?? "Passkey sign-in is unavailable.");
    const credential = await startAuthentication({ optionsJSON: options });
    const verifyResponse = await fetch("/api/auth/passkeys?action=authentication-verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response: credential }), credentials: "same-origin", cache: "no-store",
    });
    const result = await verifyResponse.json();
    if (!verifyResponse.ok) throw new Error(result.error ?? "Passkey sign-in failed.");
    location.assign("/account/");
  } catch (error) {
    show(error.message ?? "Passkey sign-in failed.");
  }
});
