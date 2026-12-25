import { auth } from "/firebase-auth.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const form = document.querySelector("#reset-form");
const message = document.querySelector("#message");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = form.querySelector('button[type="submit"]');
  const email = new FormData(form).get("email");
  if (submit) submit.disabled = true;
  message.textContent = "Sending reset link…";
  try {
    await sendPasswordResetEmail(auth, String(email).trim(), { url: new URL("/login/", window.location.origin).href });
    message.textContent = "If an account exists for that address, Firebase has sent a password reset link.";
  } catch {
    message.textContent = "Unable to send the reset link right now. Check the address and try again.";
  } finally {
    if (submit) submit.disabled = false;
  }
});
