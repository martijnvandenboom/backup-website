(async () => {
  "use strict";
  if (document.getElementById("fitness-support-btn")) return;
  const I = window.FitnessI18n || { t: (s) => s };
  const tr = (s) => I.t(s);
  const KEY = "fitness-support-vote";

  const btn = document.createElement("button");
  btn.id = "fitness-support-btn";
  btn.type = "button";
  btn.className = "fitness-support-btn";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", tr("$1 per month — tell us what you think"));
  btn.innerHTML = '<span class="fitness-support-info" aria-hidden="true">i</span><span class="fitness-support-price">$1/mo</span>';

  const overlay = document.createElement("div");
  overlay.className = "fitness-support-overlay";
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="fitness-support-popup" role="dialog" aria-modal="true" aria-labelledby="fitness-support-title">' +
    '<button type="button" class="fitness-support-close" aria-label="Close">×</button>' +
    '<h2 id="fitness-support-title">' + tr("Support Home Fitness for $1/month?") + "</h2>" +
    "<p>" + tr("Home Fitness is free today. To keep it running and ad-free — and to keep building features like Gym Fitness — we are considering a simple paid tier of just $1 per month.") + "</p>" +
    "<p>" + tr("Your vote is not a payment and does not charge you anything. It simply tells us whether enough people think this app is worth $1 per month to become a paid app. You can change your vote at any time.") + "</p>" +
    '<p class="fitness-support-counts" hidden></p>' +
    '<div class="fitness-support-actions">' +
    '<button type="button" class="fitness-support-vote fitness-support-yes">' + tr("Yes, I would pay $1/month") + "</button>" +
    '<button type="button" class="fitness-support-vote fitness-support-no">' + tr("No, keep it free") + "</button>" +
    "</div>" +
    '<p class="fitness-support-thanks" hidden></p>' +
    "</div>";

  document.body.append(btn, overlay);
  const closeBtn = overlay.querySelector(".fitness-support-close");
  const yesBtn = overlay.querySelector(".fitness-support-yes");
  const noBtn = overlay.querySelector(".fitness-support-no");
  const countsEl = overlay.querySelector(".fitness-support-counts");
  const thanksEl = overlay.querySelector(".fitness-support-thanks");

  const getStoredVote = () => {
    try { return localStorage.getItem(KEY); } catch { return null; }
  };
  const setStoredVote = (v) => {
    try { if (v) localStorage.setItem(KEY, v); } catch {}
  };

  const markButtons = (vote) => {
    yesBtn.classList.toggle("is-selected", vote === "yes");
    noBtn.classList.toggle("is-selected", vote === "no");
    yesBtn.setAttribute("aria-pressed", String(vote === "yes"));
    noBtn.setAttribute("aria-pressed", String(vote === "no"));
  };
  const showCounts = (data) => {
    if (!data || typeof data.yes !== "number") return;
    countsEl.textContent = tr("Current votes:") + " " + data.yes + " × " + tr("yes") + " · " + data.no + " × " + tr("no");
    countsEl.hidden = false;
  };

  const getToken = async () => {
    if (window.fitnessAuthReady) {
      const ready = await Promise.race([
        window.fitnessAuthReady,
        new Promise((r) => setTimeout(() => r(null), 8000)),
      ]);
      if (ready) return ready;
    }
    if (window.fitnessAuth) return window.fitnessAuth.getIdToken().catch(() => null);
    return null;
  };

  let token = null;
  const readyToken = getToken().then((t) => { token = t; return t; });

  const syncFromServer = async () => {
    const t = token || (await readyToken);
    if (!t) return;
    try {
      const res = await fetch("/api/fitness/vote", {
        headers: { Authorization: "Bearer " + t, Accept: "application/json" },
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.myVote) {
        setStoredVote(data.myVote);
        markButtons(data.myVote);
      }
      showCounts(data);
    } catch {}
  };

  const vote = async (value) => {
    setStoredVote(value);
    markButtons(value);
    thanksEl.textContent = value === "yes"
      ? tr("Thank you! Your yes vote counts — no payment is taken.")
      : tr("Thanks for your honest vote. Home Fitness stays free for now.");
    thanksEl.hidden = false;
    const t = token || (await readyToken);
    if (!t) return;
    try {
      const res = await fetch("/api/fitness/vote", {
        method: "POST",
        headers: { Authorization: "Bearer " + t, "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ vote: value }),
      });
      if (res.ok) showCounts(await res.json());
    } catch {}
  };

  markButtons(getStoredVote());
  syncFromServer();

  const open = () => {
    overlay.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    closeBtn.focus();
    syncFromServer();
  };
  const close = () => {
    overlay.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    btn.focus();
  };
  btn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) close(); });
  yesBtn.addEventListener("click", () => vote("yes"));
  noBtn.addEventListener("click", () => vote("no"));
})();
