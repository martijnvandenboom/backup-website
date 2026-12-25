import { startAuthentication } from "https://esm.sh/@simplewebauthn/browser@14.2.1";

const message = document.querySelector("#message");
const show = (text) => { if (message) message.textContent = text; };

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  show("Creating your account…");
  try {
    const response = await fetch("/api/auth/register", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.get("email"),password:form.get("password")})});
    const result = await response.json();
    show(result.message ?? result.error ?? "Registration could not be completed.");
  } catch { show("Unable to contact the server. Please try again."); }
});

document.querySelector("#login-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  show("Signing in…");
  try {
    const response = await fetch("/api/auth/login", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.get("email"),password:form.get("password")})});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Sign-in failed.");
    location.assign("/account/");
  } catch (error) { show(error.message ?? "Sign-in failed."); }
});

document.querySelector("#passkey-button")?.addEventListener("click", async () => {
  const email = document.querySelector('#login-form input[name="email"]').value.trim();
  if (!email) { show("Enter your email address first."); return; }
  show("Waiting for your passkey…");
  try {
    const optionsResponse = await fetch("/api/auth/passkeys?action=authentication-options", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});
    const options = await optionsResponse.json();
    if (!optionsResponse.ok) throw new Error(options.error ?? "Passkey sign-in is unavailable.");
    const credential = await startAuthentication({optionsJSON:options});
    const verifyResponse = await fetch("/api/auth/passkeys?action=authentication-verify", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({response:credential})});
    const result = await verifyResponse.json();
    if (!verifyResponse.ok) throw new Error(result.error ?? "Passkey sign-in failed.");
    location.assign("/account/");
  } catch (error) { show(error.message ?? "Passkey sign-in failed."); }
});
