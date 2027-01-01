(()=>{
"use strict";
const root=document.getElementById("fitness-stats");if(!root)return;
const list=document.getElementById("fitness-stats-list");
const empty=document.getElementById("fitness-stats-empty");
const token=window.fitnessAuth&&window.fitnessAuth.getToken();
if(!token){list.hidden=true;empty.textContent="Authentication token not available.";return;}
const load=async()=>{
  try{
    const res=await fetch("/api/fitness/workouts",{headers:{Authorization:"Bearer "+token,"Accept":"application/json"},credentials:"same-origin"});
    if(!res.ok){list.hidden=true;empty.textContent="Unable to load workout history.";return;}
    const data=await res.json();
    const workouts=data.workouts||[];
    if(!workouts.length){list.hidden=true;return;}
    list.innerHTML=workouts.map(w=>{
      const date=new Date(w.completed_at*1000).toLocaleDateString(undefined,{weekday:"short",year:"numeric",month:"short",day:"numeric"});
      const time=new Date(w.completed_at*1000).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit"});
      const exHtml=w.exercises.map(e=>{
        const phaseLabel={warmup:"Warm-up","main":"Main workout",cooldown:"Cool-down"}[e.phase]||e.phase;
        return `<li><span class="fitness-stats-ex-name">${escapeHtml(e.exercise_name)}</span><span class="fitness-stats-ex-phase">${phaseLabel}</span><span class="fitness-stats-ex-min">${e.duration_minutes} min</span></li>`;
      }).join("");
      return `<article class="fitness-stats-workout"><div class="fitness-stats-workout-head"><span class="fitness-stats-workout-date">${date} ${time}</span><span class="fitness-stats-workout-total">${w.total_minutes} min total</span></div><ul class="fitness-stats-ex-list">${exHtml}</ul></article>`;
    }).join("");
  }catch(e){list.hidden=true;empty.textContent="Unable to load workout history.";}
};
const escapeHtml=(s)=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
load();
})();
