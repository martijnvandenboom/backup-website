const message = document.querySelector("#message");
const show = (text) => { if (message) message.textContent = text; };

async function postJson(url, payload) {
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new Error("Network request failed. Check your connection, then try again.");
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error(`Server returned HTTP ${response.status} with an unexpected response type.`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`Server returned HTTP ${response.status}, but its response was not valid JSON.`);
  }

  if (!response.ok) {
    const detail = typeof result.error === "string" ? result.error : "The request was rejected.";
    const diagnostic = typeof result.diagnostic === "string" ? ` | Stage: ${result.diagnostic}` : "";
    const requestId = typeof result.requestId === "string" ? ` | ID: ${result.requestId}` : "";
    throw new Error(`HTTP ${response.status}: ${detail}${diagnostic}${requestId}`);
  }
  return result;
}

document.querySelector("#register-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const submit = event.currentTarget.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  show("Step 1/2: Sending registration request securely…");
  try {
    const result = await postJson("/api/auth/register", {
      email: form.get("email"),
      password: form.get("password"),
    });
    show(result.message ?? "Registration could not be completed.");
  } catch (error) {
    show(error.message ?? "Registration failed.");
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
    await postJson("/api/auth/login", {
      email: form.get("email"),
      password: form.get("password"),
    });
    location.assign("/account/");
  } catch (error) {
    show(error.message ?? "Sign-in failed.");
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.querySelector("#passkey-button")?.addEventListener("click", async () => {
  const emailInput = document.querySelector('#login-form input[name="email"]');
  const email = emailInput?.value.trim() ?? "";
  if (!email) { show("Enter your email address first."); return; }
  show("Waiting for your passkey…");
  try {
    // Load the passkey library only when the user explicitly chooses passkey sign-in.
    // A CDN failure must never prevent password-form handlers from being installed.
    const { startAuthentication } = await import("https://esm.sh/@simplewebauthn/browser@14.2.1");
    const options = await postJson("/api/auth/passkeys?action=authentication-options", { email });
    const credential = await startAuthentication({ optionsJSON: options });
    await postJson("/api/auth/passkeys?action=authentication-verify", { response: credential });
    location.assign("/account/");
  } catch (error) {
    show(error.message ?? "Passkey sign-in failed.");
  }
});
