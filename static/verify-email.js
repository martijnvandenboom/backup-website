import { t } from "/i18n.js";

// Legacy D1 verification tokens are no longer accepted. Firebase sends users
// through /auth/action/ with a one-time Firebase action code instead.
const message = document.querySelector("#message");
if (message) message.textContent = t("verify.failed");
