const message = document.querySelector("#message");
const token = new URLSearchParams(location.search).get("token");
if (!token) message.textContent = "Verification link is missing or invalid.";
else {
  try {
    const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
    const result = await response.json();
    message.textContent = result.message ?? result.error ?? "Verification could not be completed.";
  } catch { message.textContent = "Unable to contact the server. Please try again."; }
}