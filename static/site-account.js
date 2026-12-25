import { auth } from "/firebase-auth.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const signedOut = document.querySelector("#account-signed-out");
const emailLink = document.querySelector("#account-email");

onAuthStateChanged(auth, (user) => {
  if (user?.email) {
    emailLink.textContent = user.email;
    emailLink.title = user.email;
    emailLink.hidden = false;
    signedOut.hidden = true;
    return;
  }

  emailLink.hidden = true;
  signedOut.hidden = false;
});
