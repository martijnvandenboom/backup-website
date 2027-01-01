(() => {
  "use strict";

  const root = document.getElementById("fitness-stats");
  if (!root) return;

  const list = document.getElementById("fitness-stats-list");
  const empty = document.getElementById("fitness-stats-empty");
  const status = document.getElementById("fitness-stats-status");
  if (!list || !empty || !status) return;

  const showStatus = (title, detail, retry = false) => {
    status.hidden = false;
    status.replaceChildren();
    const heading = document.createElement("h2");
    heading.textContent = title;
    const message = document.createElement("p");
    message.textContent = detail;
    status.append(heading, message);
    if (retry) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "fitness-stats-retry";
      button.textContent = "Try again";
      button.addEventListener("click", load);
      status.append(button);
    }
    empty.hidden = true;
    list.hidden = true;
  };

  const waitForAuth = async () => {
    if (window.fitnessAuth?.ready) return window.fitnessAuth.ready;
    return new Promise((resolve) => {
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        window.removeEventListener("fitness-auth-ready", onReady);
        clearTimeout(timeout);
        resolve(result);
      };
      const onReady = (event) => done(event.detail || { authenticated: false });
      const timeout = setTimeout(
        () => done({ authenticated: false, reason: "initialisation-timeout" }),
        12000
      );
      window.addEventListener("fitness-auth-ready", onReady, { once: true });
      // Cover the case where the module initialises between the first check and listener registration.
      if (window.fitnessAuth?.ready) {
        window.fitnessAuth.ready.then(done);
      }
    });
  };

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const renderWorkouts = (workouts) => {
    if (!workouts.length) {
      list.hidden = true;
      empty.hidden = false;
      status.hidden = true;
      return;
    }

    empty.hidden = true;
    status.hidden = true;
    list.hidden = false;
    list.innerHTML = workouts.map((workout) => {
      const timestamp = Number(workout.completed_at);
      const date = Number.isFinite(timestamp) && timestamp > 0
        ? new Date(timestamp * 1000)
        : new Date();
      const dateText = date.toLocaleDateString(undefined, {
        weekday: "short", year: "numeric", month: "short", day: "numeric"
      });
      const timeText = date.toLocaleTimeString(undefined, {
        hour: "2-digit", minute: "2-digit"
      });
      const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
      const exerciseHtml = exercises.map((exercise) => {
        const phase = ({
          warmup: "Warm-up",
          main: "Main workout",
          cooldown: "Cool-down"
        })[exercise.phase] || exercise.phase || "Workout";
        const minutes = Number(exercise.duration_minutes);
        const skipped = exercise.status === "skipped";
        const stateLabel = skipped ? "Skipped" : "Completed";
        return `<li class="${skipped ? "is-skipped" : "is-completed"}">
          <span class="fitness-stats-ex-name">${escapeHtml(exercise.exercise_name)}</span>
          <span class="fitness-stats-ex-phase">${escapeHtml(phase)}</span>
          <span class="fitness-stats-ex-status">${stateLabel}</span>
          <span class="fitness-stats-ex-min">${Number.isFinite(minutes) ? minutes : 0} min planned</span>
        </li>`;
      }).join("");
      const total = Number(workout.total_minutes);
      const detailsHtml = exercises.length
        ? `<ul class="fitness-stats-ex-list">${exerciseHtml}</ul>`
        : `<p class="fitness-stats-no-exercises">Exercise details were not saved for this session.</p>`;
      return `<article class="fitness-stats-workout">
        <div class="fitness-stats-workout-head">
          <span class="fitness-stats-workout-date">${dateText} ${timeText}</span>
          <span class="fitness-stats-workout-total">${Number.isFinite(total) ? total : 0} min total</span>
        </div>
        ${detailsHtml}
      </article>`;
    }).join("");
  };

  async function load() {
    showStatus("Loading your workout history", "Checking your secure account session…");
    try {
      const authState = await waitForAuth();
      if (!authState?.authenticated) {
        showStatus(
          "Your session could not be verified",
          "Please sign in again to view your workout statistics.",
          true
        );
        return;
      }

      let token = await window.fitnessAuth.getFreshToken();
      if (!token) {
        showStatus(
          "Your session has expired",
          "Sign in again to securely access your workout history.",
          true
        );
        return;
      }

      let response = await fetch("/api/fitness/workouts", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store"
      });

      // A token may expire between account validation and the stats request.
      if (response.status === 401) {
        token = await window.fitnessAuth.getFreshToken();
        if (token) {
          response = await fetch("/api/fitness/workouts", {
            headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            credentials: "same-origin",
            cache: "no-store"
          });
        }
      }

      if (response.status === 401 || response.status === 403) {
        showStatus(
          "Sign-in required",
          "Your account session is no longer authorised. Please sign in again.",
          true
        );
        return;
      }
      if (!response.ok) throw new Error("Workout history request failed");

      const data = await response.json();
      renderWorkouts(Array.isArray(data.workouts) ? data.workouts : []);
    } catch {
      showStatus(
        "We couldn't load your workout history",
        "Check your connection and try again. Your saved workouts have not been changed.",
        true
      );
    }
  }

  load();
})();
