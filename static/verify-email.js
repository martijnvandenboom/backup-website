import { t } from "/i18n.js";

const message = document.querySelector("#message");
const token = new URLSearchParams(location.search).get("token");
if (!token) message.textContent = t("verify.missing");
else {
  try {
    const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
    const result = await response.json();
    message.textContent = (result.verified ? t("verify.complete") : t("verify.failed"));
  } catch { message.textContent = t("verify.offline"); }
}