import { startRegistration } from "https://esm.sh/@simplewebauthn/browser@14.2.1";
const status = document.querySelector("#account-status");
const message = document.querySelector("#message");
const response = await fetch("/api/auth/me",{cache:"no-store"});
if (!response.ok) location.replace("/login/");
else {
  const data = await response.json();
  status.textContent = `Signed in as ${data.user.email}`;
  document.querySelector("#passkey-section").hidden = false;
}
document.querySelector("#logout").addEventListener("click",async()=>{
  await fetch("/api/auth/logout",{method:"POST"});
  location.assign("/login/");
});
document.querySelector("#add-passkey").addEventListener("click",async()=>{
  message.textContent="Waiting for your device…";
  try {
    const optionsResponse=await fetch("/api/auth/passkeys?action=registration-options");
    const options=await optionsResponse.json();
    if(!optionsResponse.ok) throw new Error(options.error??"Unable to start passkey registration.");
    const credential=await startRegistration({optionsJSON:options});
    const verify=await fetch("/api/auth/passkeys?action=registration-verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({response:credential,name:"My passkey"})});
    const result=await verify.json();
    if(!verify.ok) throw new Error(result.error??"Passkey registration failed.");
    message.textContent="Passkey registered successfully.";
  } catch(error) { message.textContent=error.message??"Passkey registration failed."; }
});